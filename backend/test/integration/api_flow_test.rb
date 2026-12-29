require "test_helper"

class ApiFlowTest < ActionDispatch::IntegrationTest
  test "full API lifecycle for issues, mixed-scale assessment, candidate match, and friend groups" do
    # 1. Create configurable issues
    post "/api/v1/issues", params: {
      issue: {
        title: "Fiscal Policy",
        category: "Economic",
        left_label: "Public investment",
        right_label: "Tax cuts",
        default_weight: 8
      }
    }, as: :json
    assert_response :created
    issue_one_id = JSON.parse(response.body).dig("issue", "id")

    post "/api/v1/issues", params: {
      issue: {
        title: "Climate Policy",
        category: "Environment",
        left_label: "Clean energy transition",
        right_label: "Fossil fuel expansion",
        default_weight: 6
      }
    }, as: :json
    assert_response :created
    issue_two_id = JSON.parse(response.body).dig("issue", "id")

    # 2. Save assessment with mixed 1-5 and 1-10 scales
    post "/api/v1/assessments", params: {
      assessment: {
        title: "My Evaluation",
        ratings: [
          { issue_id: issue_one_id, raw_score: 2, scale_max: 5, weight: 8 },
          { issue_id: issue_two_id, raw_score: 4, scale_max: 10, weight: 4 }
        ]
      }
    }, as: :json
    assert_response :created
    body = JSON.parse(response.body)
    # Issue 1: (2-1)/4*100 = 25.0 (wt 8); Issue 2: (4-1)/9*100 = 33.33 (wt 4)
    # Weighted avg: (25*8 + 33.33*4)/12 = 27.78
    assert_in_delta 27.78, body.dig("assessment", "total_normalized_score"), 0.05
    assert_equal 12, body.dig("assessment", "total_weight")

    # 3. Create custom candidate and verify alignment calculation
    post "/api/v1/candidates", params: {
      candidate: {
        name: "Custom Test Profile",
        affiliation_label: "Independent",
        office: "City Council",
        positions: [
          { issue_id: issue_one_id, normalized_score: 25.0 },
          { issue_id: issue_two_id, normalized_score: 33.33 }
        ]
      }
    }, as: :json
    assert_response :created
    cand = JSON.parse(response.body)["candidate"]
    assert_in_delta 100.0, cand["alignment_pct"], 0.1

    # 4. Create friend group
    post "/api/v1/friend_groups", params: {
      friend_group: { name: "Weekend Policy Group" }
    }, as: :json
    assert_response :created
    group = JSON.parse(response.body)["friend_group"]
    assert_equal "Weekend Policy Group", group["name"]
    assert group["invite_code"].start_with?("GRP-")
  end
end
