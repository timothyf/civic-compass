module Api
  module V1
    class CandidatesController < BaseController
      def index
        assessment = if params[:assessment_id].present?
          current_user.assessments.find_by(id: params[:assessment_id])
        else
          current_user.latest_assessment
        end

        profiles = CandidateProfile.includes(candidate_issue_positions: :issue).order(:id)
        matched = Scoring::CandidateMatcher.call(
          candidate_profiles: profiles,
          assessment: assessment
        )

        render json: { candidates: matched }
      end

      def create
        candidate_attrs = params.require(:candidate)
        positions_list = candidate_attrs.fetch(:positions, [])

        profile = nil
        ActiveRecord::Base.transaction do
          profile = CandidateProfile.create!(
            name: candidate_attrs[:name],
            affiliation_label: candidate_attrs[:affiliation_label].presence || "Independent / Custom",
            office: candidate_attrs[:office],
            bio: candidate_attrs[:bio],
            source_url: candidate_attrs[:source_url],
            is_sample: false
          )

          positions_list.each do |pos|
            permitted = pos.permit(:issue_id, :normalized_score, :position_summary)
            profile.candidate_issue_positions.create!(permitted)
          end
        end

        matched = Scoring::CandidateMatcher.call(
          candidate_profiles: [ profile ],
          assessment: current_user.latest_assessment
        ).first

        render json: { candidate: matched }, status: :created
      end

      def destroy
        profile = CandidateProfile.find(params[:id])
        profile.destroy!
        head :no_content
      end
    end
  end
end
