module Api
  module V1
    class BaseController < ApplicationController
      rescue_from ActiveRecord::RecordNotFound do |e|
        render json: { error: e.message }, status: :not_found
      end

      rescue_from ActiveRecord::RecordInvalid do |e|
        render json: { errors: e.record.errors.full_messages }, status: :unprocessable_entity
      end

      private

      # Designed for seamless upgrade to JWT/session auth:
      # Honors optional X-User-Share-Code header, defaulting to local primary_user.
      def current_user
        @current_user ||= begin
          code = request.headers["X-User-Share-Code"].presence
          if code
            User.find_by!(share_code: code)
          else
            User.find_or_create_by!(username: "primary_user") do |u|
              u.display_name = "My Profile"
            end
          end
        end
      end

      def serialize_assessment(assessment)
        return nil unless assessment

        ratings = assessment.issue_ratings.includes(:issue).sort_by { |r| [ r.issue.position, r.issue_id ] }
        total_weight = ratings.sum(&:weight).to_f

        {
          id: assessment.id,
          title: assessment.title,
          total_normalized_score: assessment.total_normalized_score.to_f,
          spectrum_score: assessment.spectrum_score.to_f,
          leaning_label: assessment.leaning_label,
          total_weight: assessment.total_weight,
          rated_count: ratings.size,
          completed_at: assessment.completed_at,
          created_at: assessment.created_at,
          ratings: ratings.map do |r|
            norm = r.normalized_score.to_f
            weight_share = total_weight > 0 ? ((r.weight / total_weight) * 100.0).round(1) : 0.0
            {
              id: r.id,
              issue_id: r.issue_id,
              issue_title: r.issue.title,
              issue_category: r.issue.category,
              raw_score: r.raw_score,
              scale_max: r.scale_max,
              normalized_score: norm,
              spectrum_score: Scoring::Normalizer.to_spectrum(norm),
              weight: r.weight,
              weight_share_pct: weight_share,
              weighted_contribution: ((norm * weight_share) / 100.0).round(2)
            }
          end
        }
      end
    end
  end
end
