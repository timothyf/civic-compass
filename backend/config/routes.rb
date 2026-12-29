Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :profile, only: [ :show, :update ]
      resources :issues, only: [ :index, :create, :update, :destroy ]
      resources :assessments, only: [ :index, :show, :create ] do
        collection do
          get :current
        end
      end
      resources :candidates, only: [ :index, :create, :destroy ]
      resources :friend_groups, only: [ :index, :create ] do
        collection do
          post :join
        end
      end
    end
  end
end
