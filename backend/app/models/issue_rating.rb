class IssueRating < ApplicationRecord
  VALID_SCALES = [ 5, 10 ].freeze

  belongs_to :assessment
  belongs_to :issue

  validates :scale_max, inclusion: { in: VALID_SCALES, message: "must be 5 or 10" }
  validates :raw_score, numericality: { only_integer: true, greater_than_or_equal_to: 1 }
  validates :weight,
            numericality: { only_integer: true, greater_than_or_equal_to: 0, less_than_or_equal_to: 10 }
  validates :normalized_score,
            numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 100 }
  validates :issue_id, uniqueness: { scope: :assessment_id }
  validate :raw_score_within_scale

  before_validation :apply_default_weight
  before_validation :compute_normalized_score

  private

  def apply_default_weight
    self.weight = issue.default_weight if weight.nil? && issue.present?
  end

  def compute_normalized_score
    return if raw_score.blank? || scale_max.blank?
    return unless VALID_SCALES.include?(scale_max.to_i)

    self.normalized_score = Scoring::Normalizer.normalize(raw_score, scale_max)
  end

  def raw_score_within_scale
    return if raw_score.blank? || scale_max.blank?

    if raw_score.to_i > scale_max.to_i
      errors.add(:raw_score, "must be less than or equal to #{scale_max}")
    end
  end
end
