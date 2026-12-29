require "test_helper"

class ScoringTest < ActiveSupport::TestCase
  test "normalizes 1-5 scale accurately to 0-100 common scale" do
    assert_equal 0.0, Scoring::Normalizer.normalize(1, 5)
    assert_equal 25.0, Scoring::Normalizer.normalize(2, 5)
    assert_equal 50.0, Scoring::Normalizer.normalize(3, 5)
    assert_equal 75.0, Scoring::Normalizer.normalize(4, 5)
    assert_equal 100.0, Scoring::Normalizer.normalize(5, 5)
  end

  test "normalizes 1-10 scale accurately to 0-100 common scale" do
    assert_equal 0.0, Scoring::Normalizer.normalize(1, 10)
    assert_in_delta 44.44, Scoring::Normalizer.normalize(5, 10), 0.01
    assert_in_delta 55.56, Scoring::Normalizer.normalize(6, 10), 0.01
    assert_equal 100.0, Scoring::Normalizer.normalize(10, 10)
  end

  test "computes weighted total across mixed 1-5 and 1-10 ratings" do
    user = User.create!(username: "tester_weighted", display_name: "Tester")
    issue_a = Issue.create!(
      title: "Tax Policy",
      category: "Economic",
      left_label: "Higher progressive taxes",
      right_label: "Lower flat taxes",
      default_weight: 8
    )
    issue_b = Issue.create!(
      title: "Energy Policy",
      category: "Environment",
      left_label: "Clean energy mandates",
      right_label: "Deregulated production",
      default_weight: 4
    )

    assessment = user.assessments.create!(title: "Mixed Scale Test")
    # 5 on 1-5 => 100.0 (weight 3)
    assessment.issue_ratings.create!(issue: issue_a, raw_score: 5, scale_max: 5, weight: 3)
    # 1 on 1-10 => 0.0 (weight 1)
    assessment.issue_ratings.create!(issue: issue_b, raw_score: 1, scale_max: 10, weight: 1)

    summary = assessment.recalculate_totals!
    # Weighted avg: (100*3 + 0*1) / 4 = 75.0
    assert_equal 75.0, summary[:total_normalized_score]
    assert_equal 50.0, summary[:spectrum_score]
    assert_equal "Right-Leaning", summary[:leaning_label]
    assert_equal 4, summary[:total_weight]
  end

  test "rejects raw score exceeding selected scale" do
    user = User.create!(username: "tester_invalid", display_name: "Tester")
    issue = Issue.create!(
      title: "Healthcare",
      category: "Health",
      left_label: "Public",
      right_label: "Private",
      default_weight: 5
    )
    assessment = user.assessments.create!(title: "Invalid")
    rating = assessment.issue_ratings.build(issue: issue, raw_score: 7, scale_max: 5, weight: 5)

    assert_not rating.valid?
    assert_includes rating.errors[:raw_score], "must be less than or equal to 5"
  end
end
