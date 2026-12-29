module Api
  module V1
    class IssuesController < BaseController
      def index
        scope = Issue.ordered
        scope = scope.active if params[:active_only] == "true"
        render json: { issues: scope.map { |i| serialize_issue(i) } }
      end

      def create
        issue = Issue.create!(issue_params)
        render json: { issue: serialize_issue(issue) }, status: :created
      end

      def update
        issue = Issue.find(params[:id])
        issue.update!(issue_params)
        render json: { issue: serialize_issue(issue) }
      end

      def destroy
        issue = Issue.find(params[:id])
        issue.destroy!
        head :no_content
      end

      private

      def issue_params
        params.require(:issue).permit(
          :title,
          :category,
          :summary,
          :left_label,
          :right_label,
          :default_weight,
          :position,
          :active,
          :source_attribution
        )
      end

      def serialize_issue(issue)
        {
          id: issue.id,
          slug: issue.slug,
          title: issue.title,
          category: issue.category,
          summary: issue.summary,
          left_label: issue.left_label,
          right_label: issue.right_label,
          default_weight: issue.default_weight,
          position: issue.position,
          active: issue.active,
          source_attribution: issue.source_attribution
        }
      end
    end
  end
end
