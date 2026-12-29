class FriendGroup < ApplicationRecord
  belongs_to :owner, class_name: "User"
  has_many :friend_group_memberships, dependent: :destroy
  has_many :members, through: :friend_group_memberships, source: :user

  validates :name, presence: true
  validates :invite_code, presence: true, uniqueness: true

  before_validation :ensure_invite_code, on: :create

  private

  def ensure_invite_code
    return if invite_code.present?

    loop do
      candidate = "GRP-#{SecureRandom.alphanumeric(5).upcase}"
      unless FriendGroup.exists?(invite_code: candidate)
        self.invite_code = candidate
        break
      end
    end
  end
end
