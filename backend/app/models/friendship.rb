class Friendship < ApplicationRecord
  STATUSES = %w[pending accepted declined].freeze

  belongs_to :user
  belongs_to :friend, class_name: "User"

  validates :status, inclusion: { in: STATUSES }
  validates :friend_id, uniqueness: { scope: :user_id }
end
