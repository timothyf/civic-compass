class CandidateIssuePosition < ApplicationRecord
  belongs_to :candidate_profile
  belongs_to :issue

  validates :normalized_score,
            numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 100 }
  validates :issue_id, uniqueness: { scope: :candidate_profile_id }
end
