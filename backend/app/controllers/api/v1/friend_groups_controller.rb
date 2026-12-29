module Api
  module V1
    class FriendGroupsController < BaseController
      def index
        groups = current_user.friend_groups.includes(members: :assessments).order(created_at: :desc)

        render json: {
          friend_groups: groups.map { |g| serialize_group(g) }
        }
      end

      def create
        name = params.require(:friend_group).require(:name)
        group = nil

        ActiveRecord::Base.transaction do
          group = current_user.owned_friend_groups.create!(name: name)
          group.friend_group_memberships.create!(user: current_user, role: "owner")
        end

        render json: { friend_group: serialize_group(group) }, status: :created
      end

      def join
        invite_code = params.require(:invite_code).to_s.strip.upcase
        group = FriendGroup.find_by!(invite_code: invite_code)
        group.friend_group_memberships.find_or_create_by!(user: current_user) do |m|
          m.role = "member"
        end

        render json: { friend_group: serialize_group(group) }
      end

      private

      def serialize_group(group)
        members_data = group.members.map do |member|
          latest = member.latest_assessment
          {
            user_id: member.id,
            display_name: member.display_name,
            share_code: member.share_code,
            is_current_user: member.id == current_user.id,
            latest_normalized_score: latest&.total_normalized_score&.to_f,
            leaning_label: latest&.leaning_label
          }
        end

        scored = members_data.filter_map { |m| m[:latest_normalized_score] }
        avg = scored.any? ? (scored.sum / scored.size).round(1) : nil

        {
          id: group.id,
          name: group.name,
          invite_code: group.invite_code,
          member_count: members_data.size,
          average_normalized_score: avg,
          members: members_data
        }
      end
    end
  end
end
