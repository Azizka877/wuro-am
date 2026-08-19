from rest_framework import generics, permissions
from rest_framework.response import Response  
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken  
from django.contrib.auth import get_user_model
from .serializers import UserSerializer, RegisterSerializer,  CustomTokenObtainPairSerializer, AgentVerificationSerializer
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser
from .models import AgentVerification
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from biens.models import Bien
from biens.serializers import BienListSerializer

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    # ⬅️ AJOUTE TOUTE CETTE MÉTHODE
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Génère les tokens pour auto-login
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        })

class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer





class AgentVerificationView(generics.CreateAPIView):
    serializer_class = AgentVerificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request, *args, **kwargs):
        if hasattr(request.user, 'verification'):
            return Response(
                {"detail": "Vous avez déjà soumis une demande de vérification."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        
        return Response(
            {"detail": "Votre demande a été soumise. Notre équipe la vérifiera sous 24h."},
            status=status.HTTP_201_CREATED
        )



class AgentPublicProfileView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, user_id):
        try:
            agent = User.objects.get(id=user_id, est_agent=True)
        except User.DoesNotExist:
            return Response({"detail": "Agent non trouvé."}, status=404)

        # Récupérer les biens actifs de l'agent
        biens = Bien.objects.filter(agent=agent, is_active=True).select_related('localisation', 'agent').prefetch_related('images')
        biens_serializer = BienListSerializer(biens, many=True, context={'request': request})

        # Calcul de la moyenne des avis (si tu as un modèle Avis lié au bien)
        # Pour faire simple, on renvoie les infos de base + les biens
        data = {
            "id": agent.id,
            "nom_complet": agent.get_full_name() or agent.username,
            "telephone": agent.telephone,
            "whatsapp": agent.whatsapp,
            "verification_statut": getattr(agent.verification, 'statut', None) if hasattr(agent, 'verification') else None,
            "date_inscription": agent.date_joined,
            "biens": biens_serializer.data
        }
        return Response(data)