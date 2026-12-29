class CandidateProfile < ApplicationRecord
  has_many :candidate_issue_positions, dependent: :destroy

  validates :name, presence: true
  validates :affiliation_label, presence: true
end
