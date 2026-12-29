class CreateCivicCompassSchema < ActiveRecord::Migration[7.2]
  def change
    create_table :users do |t|
      t.string :username, null: false
      t.string :display_name, null: false
      t.string :share_code, null: false
      t.string :email
      t.timestamps
    end
    add_index :users, :username, unique: true
    add_index :users, :share_code, unique: true

    create_table :issues do |t|
      t.string :slug, null: false
      t.string :title, null: false
      t.string :category, null: false, default: "Policy"
      t.text :summary
      t.string :left_label, null: false
      t.string :right_label, null: false
      t.integer :default_weight, null: false, default: 5
      t.integer :position, null: false, default: 0
      t.boolean :active, null: false, default: true
      t.string :source_attribution
      t.timestamps
    end
    add_index :issues, :slug, unique: true
    add_index :issues, :position

    create_table :assessments do |t|
      t.references :user, null: false, foreign_key: true
      t.string :title, null: false, default: "Political Issue Evaluation"
      t.decimal :total_normalized_score, precision: 5, scale: 2
      t.decimal :spectrum_score, precision: 6, scale: 2
      t.string :leaning_label
      t.integer :total_weight, null: false, default: 0
      t.datetime :completed_at
      t.timestamps
    end

    create_table :issue_ratings do |t|
      t.references :assessment, null: false, foreign_key: true
      t.references :issue, null: false, foreign_key: true
      t.integer :raw_score, null: false
      t.integer :scale_max, null: false, default: 5
      t.decimal :normalized_score, precision: 5, scale: 2, null: false
      t.integer :weight, null: false, default: 5
      t.timestamps
    end
    add_index :issue_ratings, [ :assessment_id, :issue_id ], unique: true

    create_table :candidate_profiles do |t|
      t.string :name, null: false
      t.string :affiliation_label, null: false
      t.string :office
      t.text :bio
      t.string :source_url
      t.boolean :is_sample, null: false, default: false
      t.timestamps
    end

    create_table :candidate_issue_positions do |t|
      t.references :candidate_profile, null: false, foreign_key: true
      t.references :issue, null: false, foreign_key: true
      t.decimal :normalized_score, precision: 5, scale: 2, null: false
      t.string :position_summary
      t.timestamps
    end
    add_index :candidate_issue_positions,
              [ :candidate_profile_id, :issue_id ],
              unique: true,
              name: "idx_candidate_issue_positions_unique"

    # Social expansion schema: friends & friend group score comparisons
    create_table :friendships do |t|
      t.references :user, null: false, foreign_key: true
      t.references :friend, null: false, foreign_key: { to_table: :users }
      t.string :status, null: false, default: "pending"
      t.timestamps
    end
    add_index :friendships, [ :user_id, :friend_id ], unique: true

    create_table :friend_groups do |t|
      t.references :owner, null: false, foreign_key: { to_table: :users }
      t.string :name, null: false
      t.string :invite_code, null: false
      t.timestamps
    end
    add_index :friend_groups, :invite_code, unique: true

    create_table :friend_group_memberships do |t|
      t.references :friend_group, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :role, null: false, default: "member"
      t.timestamps
    end
    add_index :friend_group_memberships,
              [ :friend_group_id, :user_id ],
              unique: true,
              name: "idx_group_memberships_unique"
  end
end
