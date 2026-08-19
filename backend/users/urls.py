from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import AgentPublicProfileView, AgentVerificationView, RegisterView, ProfileView, CustomTokenObtainPairView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('verifier/', AgentVerificationView.as_view(), name='verifier'),
    path('agents/<int:user_id>/', AgentPublicProfileView.as_view(), name='agent-public-profile'),
]