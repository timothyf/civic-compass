module Scoring
  class CandidateMatcher
    def self.call(candidate_profiles:, assessment: nil)
      new(candidate_profiles: candidate_profiles, assessment: assessment).call
    end

    def initialize(candidate_profiles:, assessment:)
      @candidate_profiles = candidate_profiles
      @assessment = assessment
      @ratings_by_issue = if assessment
        assessment.issue_ratings.includes(:issue).index_by(&:issue_id)
      else
        {}
      end
    end

    def call
      results = @candidate_profiles.map { |profile| score_profile(profile) }
      results.sort_by { |entry| -(entry[:alignment_pct] || -1.0) }
    end

    private

    def score_profile(profile)
      positions = profile.candidate_issue_positions.includes(:issue).sort_by { |p| p.issue.position }
      weighted_diff_sum = 0.0
      total_weight = 0.0

      comparisons = positions.map do |pos|
        user_rating = @ratings_by_issue[pos.issue_id]
        cand_norm = pos.normalized_score.to_f

        if user_rating
          user_norm = user_rating.normalized_score.to_f
          weight = user_rating.weight.to_i
          diff = (user_norm - cand_norm).abs
          weighted_diff_sum += diff * weight
          total_weight += weight
          issue_alignment = (100.0 - diff).round(1)
        else
          user_norm = nil
          weight = nil
          issue_alignment = nil
        end

        {
          issue_id: pos.issue_id,
          issue_title: pos.issue.title,
          candidate_normalized_score: cand_norm,
          position_summary: pos.position_summary,
          user_normalized_score: user_norm,
          weight: weight,
          issue_alignment_pct: issue_alignment
        }
      end

      alignment_pct = if total_weight > 0
        (100.0 - (weighted_diff_sum / total_weight)).clamp(0.0, 100.0).round(1)
      end

      {
        id: profile.id,
        name: profile.name,
        affiliation_label: profile.affiliation_label,
        office: profile.office,
        bio: profile.bio,
        source_url: profile.source_url,
        is_sample: profile.is_sample,
        alignment_pct: alignment_pct,
        issue_comparisons: comparisons
      }
    end
  end
end
