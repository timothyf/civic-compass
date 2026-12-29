module Scoring
  class AssessmentCalculator
    def self.call(ratings)
      new(ratings).call
    end

    def initialize(ratings)
      @ratings = ratings.to_a
    end

    def call
      total_weight = @ratings.sum { |r| r.weight.to_i }

      if @ratings.empty? || total_weight.zero?
        return {
          total_normalized_score: 50.0,
          spectrum_score: 0.0,
          leaning_label: Normalizer.leaning_label(50.0),
          total_weight: total_weight,
          rated_count: @ratings.size
        }
      end

      weighted_sum = @ratings.sum { |r| r.normalized_score.to_f * r.weight.to_i }
      total_norm = (weighted_sum / total_weight.to_f).round(2)

      {
        total_normalized_score: total_norm,
        spectrum_score: Normalizer.to_spectrum(total_norm),
        leaning_label: Normalizer.leaning_label(total_norm),
        total_weight: total_weight,
        rated_count: @ratings.size
      }
    end
  end
end
