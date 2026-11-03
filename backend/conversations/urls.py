from django.urls import path
from .views import MessageDetailView, MessageListCreateView

urlpatterns = [
    path('', MessageListCreateView.as_view(), name='messages'),
    path("", MessageListCreateView.as_view()),
    path("<int:pk>/", MessageDetailView.as_view())
]