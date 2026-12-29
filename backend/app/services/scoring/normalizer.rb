module Scoring
  class Normalizer
    # Linearly normalizes a 1..scale_max rating onto a common 0.0..100.0 scale.
    #   1..5  => 1->0.0, 3->50.0, 5->100.0
    #   1..10 => 1->0.0, 5->44.44, 6->55.56, 10->100.0
    def self.normalize(raw_score, scale_max)
      max = scale_max.to_i
      raise ArgumentError, "scale_max must be 5 or 10" unless [ 5, 10 ].include?(max)

      raw = raw_score.to_f.clamp(1.0, max.to_f)
      (((raw - 1.0) / (max - 1.0)) * 100.0).round(2)
    end

    # Converts a 0..100 common score onto a signed -100..+100 Left-to-Right spectrum.
    def self.to_spectrum(normalized_score)
      ((normalized_score.to_f - 50.0) * 2.0).round(2)
    end

    def self.leaning_label(normalized_score)
      score = normalized_score.to_f
      return "Strongly Left" if score <= 22.0
      return "Left-Leaning" if score <= 38.0
      return "Center-Left" if score <= 46.0
      return "Balanced / Center" if score < 54.0
      return "Center-Right" if score < 62.0
      return "Right-Leaning" if score < 78.0

      "Strongly Right"
    end
  end
end
