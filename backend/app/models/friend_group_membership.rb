class FriendGroupMembership < ApplicationRecord
  belongs_to :friend_group
  belongs_to :user

  validates :role, inclusion: { in: %w[owner member] }
  validates :user_id, uniqueness: { scope: :friend_group_id }
end
