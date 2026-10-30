from django.urls import path
from .auth_views import LoginView, RefreshView, LogoutView   # ⬅️ nouvelles vues
from .views import (
    AgentPublicProfileView,
    AgentVerificationView,
    RegisterView,
    ProfileView,
    download_carte_pro,
    download_piece_identite,
    ChangePasswordView
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),          
    path('refresh/', RefreshView.as_view(), name='token-refresh'),  
    path('logout/', LogoutView.as_view(), name='logout'),       
    path('profile/', ProfileView.as_view(), name='profile'),
        path('password/', ChangePasswordView.as_view(), name='change-password'),
    path('verifier/', AgentVerificationView.as_view(), name='verifier'),
    path('agents/<int:user_id>/', AgentPublicProfileView.as_view(), name='agent-public-profile'),
    path('verification/<int:user_id>/piece-identite/', download_piece_identite, name='download-piece-identite'),
    path('verification/<int:user_id>/carte-pro/', download_carte_pro, name='download-carte-pro'),
]