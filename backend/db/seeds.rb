# Idempotent seed data for Civic Compass
# Policy issue categories grounded in Pew Research Center public opinion research (2025-2026):
# - "How Americans see the parties on key issues" (Oct 2025)
# - "Beyond Red vs. Blue: The Political Typology" (June 2026)
# - "Economy Is Top Issue in Midterms for All Voters" (Oct 2026)

ActiveRecord::Base.transaction do
  primary_user = User.find_or_create_by!(username: "primary_user") do |u|
    u.display_name = "My Profile"
  end

  issues_data = [
    {
      slug: "economy-fiscal-policy",
      title: "Economy & Fiscal Policy",
      category: "Economic",
      summary: "Balancing public investment and progressive taxation against lower tax rates, deregulation, and federal spending limits.",
      left_label: "Public investment & progressive taxation",
      right_label: "Lower taxes & reduced federal spending",
      default_weight: 9,
      position: 1,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "health-care-policy",
      title: "Health Care Coverage",
      category: "Health",
      summary: "The balance between expanding publicly backed health coverage versus encouraging private, market-driven health plans.",
      left_label: "Expanded public coverage & cost controls",
      right_label: "Market-based private insurance & competition",
      default_weight: 8,
      position: 2,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "immigration-border-policy",
      title: "Immigration & Border Policy",
      category: "Governance",
      summary: "Emphasizing legal pathways and humanitarian admissions versus prioritizing stricter border enforcement and admission caps.",
      left_label: "Expanded legal pathways & humanitarian relief",
      right_label: "Stricter border enforcement & lower limits",
      default_weight: 8,
      position: 3,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "crime-public-safety",
      title: "Crime & Public Safety",
      category: "Governance",
      summary: "Focusing on criminal justice reform and preventive community programs versus expanded policing and stricter sentencing.",
      left_label: "Community prevention & justice reform",
      right_label: "Expanded policing & tougher enforcement",
      default_weight: 7,
      position: 4,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "environment-energy",
      title: "Environment & Energy Transition",
      category: "Environment",
      summary: "Accelerating renewable energy transitions and emissions standards versus prioritizing domestic fossil-fuel output and deregulation.",
      left_label: "Clean energy transition & climate regulation",
      right_label: "Domestic energy production & deregulation",
      default_weight: 7,
      position: 5,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "gun-policy",
      title: "Firearm & Gun Policy",
      category: "Rights & Safety",
      summary: "Weighing broader firearm regulations and universal background checks against strong protections for gun ownership rights.",
      left_label: "Stricter firearm regulations & restrictions",
      right_label: "Broad Second Amendment protections",
      default_weight: 7,
      position: 6,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "reproductive-policy",
      title: "Abortion & Reproductive Policy",
      category: "Social",
      summary: "Federal and state legal frameworks governing access to abortion and reproductive health services.",
      left_label: "Broad legal access to abortion care",
      right_label: "Legal restrictions on abortion",
      default_weight: 7,
      position: 7,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "social-safety-net",
      title: "Social Safety Net & Government Role",
      category: "Economic",
      summary: "The scope of federal assistance programs for housing, nutrition, and income support versus targeted, limited government aid.",
      left_label: "Broader federal assistance programs",
      right_label: "Targeted aid & limited federal scope",
      default_weight: 6,
      position: 8,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "voting-election-policy",
      title: "Voting & Election Administration",
      category: "Governance",
      summary: "Expanding early voting and mail-in ballot access versus tightening voter identification and verification rules.",
      left_label: "Broader mail-in & early voting access",
      right_label: "Stricter voter ID & verification rules",
      default_weight: 6,
      position: 9,
      source_attribution: "Pew Research Center (2025–2026)"
    },
    {
      slug: "foreign-policy-aid",
      title: "Foreign Policy & International Aid",
      category: "Foreign Policy",
      summary: "Prioritizing multilateral alliances and international aid versus focusing resources primarily on domestic priorities.",
      left_label: "Multilateral alliances & international aid",
      right_label: "Domestic prioritization & selective engagement",
      default_weight: 5,
      position: 10,
      source_attribution: "Pew Research Center (2025–2026)"
    }
  ]

  issues_by_slug = {}
  issues_data.each do |attrs|
    issue = Issue.find_or_initialize_by(slug: attrs[:slug])
    issue.assign_attributes(attrs.merge(active: true))
    issue.save!
    issues_by_slug[issue.slug] = issue
  end

  # Illustrative, non-real platform templates (is_sample: true) to demonstrate alignment math
  # without assigning subjective scores to real candidates.
  sample_profiles = [
    {
      name: "Public-Investment Progressive Platform",
      affiliation_label: "Sample Archetype · Left",
      office: "Illustrative Policy Template",
      bio: "Emphasizes expanded public health coverage, climate regulation, stronger social safety nets, and broad voting access.",
      is_sample: true,
      positions: {
        "economy-fiscal-policy" => 15,
        "health-care-policy" => 10,
        "immigration-border-policy" => 20,
        "crime-public-safety" => 22,
        "environment-energy" => 10,
        "gun-policy" => 12,
        "reproductive-policy" => 10,
        "social-safety-net" => 15,
        "voting-election-policy" => 15,
        "foreign-policy-aid" => 25
      }
    },
    {
      name: "Pragmatic Center-Left Platform",
      affiliation_label: "Sample Archetype · Center-Left",
      office: "Illustrative Policy Template",
      bio: "Combines targeted social programs and clean-energy incentives with moderate stances on fiscal balance and public safety.",
      is_sample: true,
      positions: {
        "economy-fiscal-policy" => 35,
        "health-care-policy" => 30,
        "immigration-border-policy" => 42,
        "crime-public-safety" => 48,
        "environment-energy" => 28,
        "gun-policy" => 30,
        "reproductive-policy" => 25,
        "social-safety-net" => 35,
        "voting-election-policy" => 30,
        "foreign-policy-aid" => 32
      }
    },
    {
      name: "Pragmatic Center-Right Platform",
      affiliation_label: "Sample Archetype · Center-Right",
      office: "Illustrative Policy Template",
      bio: "Prioritizes fiscal restraint, private-sector growth, and border security alongside moderate positions on select social policies.",
      is_sample: true,
      positions: {
        "economy-fiscal-policy" => 72,
        "health-care-policy" => 65,
        "immigration-border-policy" => 68,
        "crime-public-safety" => 72,
        "environment-energy" => 62,
        "gun-policy" => 68,
        "reproductive-policy" => 58,
        "social-safety-net" => 66,
        "voting-election-policy" => 68,
        "foreign-policy-aid" => 55
      }
    },
    {
      name: "Market-Oriented Conservative Platform",
      affiliation_label: "Sample Archetype · Right",
      office: "Illustrative Policy Template",
      bio: "Prioritizes lower taxes, deregulation, domestic energy production, strong border enforcement, and strict Second Amendment protections.",
      is_sample: true,
      positions: {
        "economy-fiscal-policy" => 88,
        "health-care-policy" => 85,
        "immigration-border-policy" => 90,
        "crime-public-safety" => 86,
        "environment-energy" => 88,
        "gun-policy" => 92,
        "reproductive-policy" => 86,
        "social-safety-net" => 85,
        "voting-election-policy" => 86,
        "foreign-policy-aid" => 78
      }
    }
  ]

  sample_profiles.each do |p_attrs|
    profile = CandidateProfile.find_or_initialize_by(name: p_attrs[:name], is_sample: true)
    profile.assign_attributes(p_attrs.except(:positions))
    profile.save!

    p_attrs[:positions].each do |slug, score|
      issue = issues_by_slug[slug]
      next unless issue

      pos = profile.candidate_issue_positions.find_or_initialize_by(issue: issue)
      pos.normalized_score = score
      pos.save!
    end
  end

  # Future-ready Friend Group demo preview
  friend_a = User.find_or_create_by!(username: "sample_friend_maya") { |u| u.display_name = "Maya (Sample Friend)" }
  friend_b = User.find_or_create_by!(username: "sample_friend_jordan") { |u| u.display_name = "Jordan (Sample Friend)" }

  if friend_a.assessments.empty?
    a = friend_a.assessments.create!(title: "Sample Evaluation")
    issues_by_slug.values.each_with_index do |issue, idx|
      a.issue_ratings.create!(issue: issue, raw_score: idx.even? ? 2 : 4, scale_max: idx.even? ? 5 : 10, weight: issue.default_weight)
    end
    a.recalculate_totals!
  end

  if friend_b.assessments.empty?
    b = friend_b.assessments.create!(title: "Sample Evaluation")
    issues_by_slug.values.each_with_index do |issue, idx|
      b.issue_ratings.create!(issue: issue, raw_score: idx.even? ? 4 : 7, scale_max: idx.even? ? 5 : 10, weight: issue.default_weight)
    end
    b.recalculate_totals!
  end

  demo_group = FriendGroup.find_or_create_by!(owner: primary_user, name: "Civic Discussion Circle (Preview)")
  FriendGroupMembership.find_or_create_by!(friend_group: demo_group, user: primary_user) { |m| m.role = "owner" }
  FriendGroupMembership.find_or_create_by!(friend_group: demo_group, user: friend_a) { |m| m.role = "member" }
  FriendGroupMembership.find_or_create_by!(friend_group: demo_group, user: friend_b) { |m| m.role = "member" }
end

puts "Seeded #{Issue.count} issues, #{CandidateProfile.count} platform templates, and #{FriendGroup.count} friend group."
