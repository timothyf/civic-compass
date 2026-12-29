module Api
  module V1
    class AssessmentsController < BaseController
      def index
        assessments = current_user.assessments.order(completed_at: :desc, created_at: :desc).limit(20)
        render json: {
          assessments: assessments.map do |a|
            {
              id: a.id,
              title: a.title,
              total_normalized_score: a.total_normalized_score.to_f,
              spectrum_score: a.spectrum_score.to_f,
              leaning_label: a.leaning_label,
              total_weight: a.total_weight,
              completed_at: a.completed_at,
              created_at: a.created_at
            }
          end
        }
      end

      def current
        latest = current_user.latest_assessment
        render json: { assessment: serialize_assessment(latest) }
      end

      def show
        assessment = current_user.assessments.find(params[:id])
        render json: { assessment: serialize_assessment(assessment) }
      end

      def create
        assessment_attrs = params.require(:assessment)
        ratings_list = assessment_attrs.fetch(:ratings, [])

        if ratings_list.blank?
          return render json: { error: "At least one issue rating is required" }, status: :unprocessable_entity
        end

        assessment = nil
        ActiveRecord::Base.transaction do
          assessment = current_user.assessments.create!(
            title: assessment_attrs[:title].presence || "Political Issue Evaluation"
          )

          ratings_list.each do |r|
            permitted = r.permit(:issue_id, :raw_score, :scale_max, :weight)
            assessment.issue_ratings.create!(
              issue_id: permitted[:issue_id],
              raw_score: permitted[:raw_score],
              scale_max: permitted[:scale_max],
              weight: permitted[:weight]
            )
          end

          assessment.recalculate_totals!
        end

        candidates = CandidateProfile.includes(candidate_issue_positions: :issue).all
        alignments = Scoring::CandidateMatcher.call(
          candidate_profiles: candidates,
          assessment: assessment
        )

        render json: {
          assessment: serialize_assessment(assessment),
          candidate_alignments: alignments
        }, status: :created
      end
    end
  end
end
