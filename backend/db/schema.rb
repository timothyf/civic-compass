# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.2].define(version: 2026_12_29_000001) do
  create_table "assessments", force: :cascade do |t|
    t.integer "user_id", null: false
    t.string "title", default: "Political Issue Evaluation", null: false
    t.decimal "total_normalized_score", precision: 5, scale: 2
    t.decimal "spectrum_score", precision: 6, scale: 2
    t.string "leaning_label"
    t.integer "total_weight", default: 0, null: false
    t.datetime "completed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_assessments_on_user_id"
  end

  create_table "candidate_issue_positions", force: :cascade do |t|
    t.integer "candidate_profile_id", null: false
    t.integer "issue_id", null: false
    t.decimal "normalized_score", precision: 5, scale: 2, null: false
    t.string "position_summary"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["candidate_profile_id", "issue_id"], name: "idx_candidate_issue_positions_unique", unique: true
    t.index ["candidate_profile_id"], name: "index_candidate_issue_positions_on_candidate_profile_id"
    t.index ["issue_id"], name: "index_candidate_issue_positions_on_issue_id"
  end

  create_table "candidate_profiles", force: :cascade do |t|
    t.string "name", null: false
    t.string "affiliation_label", null: false
    t.string "office"
    t.text "bio"
    t.string "source_url"
    t.boolean "is_sample", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "friend_group_memberships", force: :cascade do |t|
    t.integer "friend_group_id", null: false
    t.integer "user_id", null: false
    t.string "role", default: "member", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["friend_group_id", "user_id"], name: "idx_group_memberships_unique", unique: true
    t.index ["friend_group_id"], name: "index_friend_group_memberships_on_friend_group_id"
    t.index ["user_id"], name: "index_friend_group_memberships_on_user_id"
  end

  create_table "friend_groups", force: :cascade do |t|
    t.integer "owner_id", null: false
    t.string "name", null: false
    t.string "invite_code", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["invite_code"], name: "index_friend_groups_on_invite_code", unique: true
    t.index ["owner_id"], name: "index_friend_groups_on_owner_id"
  end

  create_table "friendships", force: :cascade do |t|
    t.integer "user_id", null: false
    t.integer "friend_id", null: false
    t.string "status", default: "pending", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["friend_id"], name: "index_friendships_on_friend_id"
    t.index ["user_id", "friend_id"], name: "index_friendships_on_user_id_and_friend_id", unique: true
    t.index ["user_id"], name: "index_friendships_on_user_id"
  end

  create_table "issue_ratings", force: :cascade do |t|
    t.integer "assessment_id", null: false
    t.integer "issue_id", null: false
    t.integer "raw_score", null: false
    t.integer "scale_max", default: 5, null: false
    t.decimal "normalized_score", precision: 5, scale: 2, null: false
    t.integer "weight", default: 5, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["assessment_id", "issue_id"], name: "index_issue_ratings_on_assessment_id_and_issue_id", unique: true
    t.index ["assessment_id"], name: "index_issue_ratings_on_assessment_id"
    t.index ["issue_id"], name: "index_issue_ratings_on_issue_id"
  end

  create_table "issues", force: :cascade do |t|
    t.string "slug", null: false
    t.string "title", null: false
    t.string "category", default: "Policy", null: false
    t.text "summary"
    t.string "left_label", null: false
    t.string "right_label", null: false
    t.integer "default_weight", default: 5, null: false
    t.integer "position", default: 0, null: false
    t.boolean "active", default: true, null: false
    t.string "source_attribution"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["position"], name: "index_issues_on_position"
    t.index ["slug"], name: "index_issues_on_slug", unique: true
  end

  create_table "users", force: :cascade do |t|
    t.string "username", null: false
    t.string "display_name", null: false
    t.string "share_code", null: false
    t.string "email"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["share_code"], name: "index_users_on_share_code", unique: true
    t.index ["username"], name: "index_users_on_username", unique: true
  end

  add_foreign_key "assessments", "users"
  add_foreign_key "candidate_issue_positions", "candidate_profiles"
  add_foreign_key "candidate_issue_positions", "issues"
  add_foreign_key "friend_group_memberships", "friend_groups"
  add_foreign_key "friend_group_memberships", "users"
  add_foreign_key "friend_groups", "users", column: "owner_id"
  add_foreign_key "friendships", "users"
  add_foreign_key "friendships", "users", column: "friend_id"
  add_foreign_key "issue_ratings", "assessments"
  add_foreign_key "issue_ratings", "issues"
end
