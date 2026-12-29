class User < ApplicationRecord
  has_many :assessments, dependent: :destroy
  has_many :friendships, dependent: :destroy
  has_many :friends, through: :friendships
  has_many :owned_friend_groups, class_name: "FriendGroup", foreign_key: :owner_id, dependent: :destroy
  has_many :friend_group_memberships, dependent: :destroy
  has_many :friend_groups, through: :friend_group_memberships

  validates :username, presence: true, uniqueness: true
  validates :display_name, presence: true
  validates :share_code, presence: true, uniqueness: true

  before_validation :ensure_share_code, on: :create

  def latest_assessment
    assessments.order(completed_at: :desc, created_at: :desc).first
  end

  private

  def ensure_share_code
    return if share_code.present?

    loop do
      candidate = "CC-#{SecureRandom.alphanumeric(6).upcase}"
      unless User.exists?(share_code: candidate)
        self.share_code = candidate
        break
      end
    end
  end
end
