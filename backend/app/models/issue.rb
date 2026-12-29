class Issue < ApplicationRecord
  has_many :issue_ratings, dependent: :destroy
  has_many :candidate_issue_positions, dependent: :destroy

  validates :title, presence: true
  validates :slug, presence: true, uniqueness: true
  validates :category, presence: true
  validates :left_label, presence: true
  validates :right_label, presence: true
  validates :default_weight,
            numericality: { only_integer: true, greater_than_or_equal_to: 1, less_than_or_equal_to: 10 }

  scope :active, -> { where(active: true) }
  scope :ordered, -> { order(position: :asc, id: :asc) }

  before_validation :ensure_slug
  before_create :assign_next_position

  private

  def ensure_slug
    return if slug.present? || title.blank?

    base = title.parameterize
    candidate = base
    suffix = 2
    while Issue.where.not(id: id).exists?(slug: candidate)
      candidate = "#{base}-#{suffix}"
      suffix += 1
    end
    self.slug = candidate
  end

  def assign_next_position
    return if position.present? && position > 0

    self.position = (Issue.maximum(:position) || 0) + 1
  end
end
