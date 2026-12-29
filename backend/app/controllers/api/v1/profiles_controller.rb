module Api
  module V1
    class ProfilesController < BaseController
      def show
        render json: { profile: serialize_profile(current_user) }
      end

      def update
        current_user.update!(profile_params)
        render json: { profile: serialize_profile(current_user) }
      end

      private

      def profile_params
        params.require(:profile).permit(:display_name, :email)
      end

      def serialize_profile(user)
        {
          id: user.id,
          username: user.username,
          display_name: user.display_name,
          share_code: user.share_code,
          friend_count: user.friendships.where(status: "accepted").count,
          group_count: user.friend_groups.count
        }
      end
    end
  end
end
