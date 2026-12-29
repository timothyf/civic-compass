class Assessment < ApplicationRecord
  belongs_to :user
  has_many :issue_ratings, dependent: :destroy

  validates :title, presence: true

  def recalculate_totals!
    summary = Scoring::AssessmentCalculator.call(issue_ratings.reload)
    update!(
      total_normalized_score: summary[:total_normalized_score],
      spectrum_score: summary[:spectrum_score],
      leaning_label: summary[:leaning_label],
      total_weight: summary[:total_weight],
      completed_at: Time.current
    )
    summary
  end
end
