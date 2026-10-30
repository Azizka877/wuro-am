import os
from rest_framework import generics, permissions, status
from rest_framework.response import Response  
from rest_framework_simplejwt.tokens import RefreshToken  
from django.contrib.auth import get_user_model
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from django.http import FileResponse
from django.shortcuts import get_object_or_404

from .throttles import AuthRateThrottle
from rest_framework.throttling import ScopedRateThrottle

from .serializers import (
    UserSerializer, 
    RegisterSerializer,  
    AgentVerificationSerializer,
    ChangePasswordSerializer
)
from django.db import IntegrityError
from .models import AgentVerification, VerificationStatus
from biens.models import Bien
from biens.serializers import BienListSerializer
from .auth_views import pose_refresh_cookie

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthRateThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                # ⬅️ plus de 'refresh' dans le JSON
            },
            status=status.HTTP_201_CREATED,   # ⬅️ tu oubliais le 201 (création !)
        )
        pose_refresh_cookie(response, str(refresh))
        return response


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user







class AgentVerificationView(generics.CreateAPIView):
    serializer_class = AgentVerificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, *args, **kwargs):
        existante = getattr(request.user, "verification", None)

        if existante:
            if existante.statut == VerificationStatus.APPROUVE:
                return Response(
                    {"detail": "Votre compte est déjà vérifié."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if existante.statut == VerificationStatus.EN_ATTENTE:
                return Response(
                    {"detail": "Une demande est déjà en cours d'examen."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            # ── ici : statut REJETE → purge fichiers + ligne, puis resoumission
            if existante.piece_identite:
                existante.piece_identite.delete(save=False)
            if existante.carte_pro:
                existante.carte_pro.delete(save=False)
            existante.delete()

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            serializer.save(user=request.user)
        except IntegrityError:
            return Response(
                {"detail": "Vous avez déjà soumis une demande de vérification."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {"detail": "Votre demande a été soumise. Notre équipe la vérifiera sous 24h."},
            status=status.HTTP_201_CREATED,
        )

class AgentPublicProfileView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, user_id):
        try:
            agent = User.objects.get(id=user_id, est_agent=True)
        except User.DoesNotExist:
            return Response({"detail": "Agent non trouvé."}, status=404)

        biens = Bien.objects.filter(
            agent=agent, 
            is_active=True
        ).select_related('localisation', 'agent').prefetch_related('images')
        
        biens_serializer = BienListSerializer(
            biens, 
            many=True, 
            context={'request': request}
        )

        data = {
            "id": agent.id,
            "nom_complet": agent.get_full_name() or agent.username,
            "telephone": agent.telephone,
            "whatsapp": agent.whatsapp,
            "verification_statut": getattr(
                agent.verification, 'statut', None
            ) if hasattr(agent, 'verification') else None,
            "date_inscription": agent.date_joined,
            "biens": biens_serializer.data
        }
        return Response(data)       







def _servir_document(request, user_id: int, champ: str, prefixe: str):
    if not (request.user.is_staff or request.user.id == user_id):
        return Response({"detail": "Vous n'avez pas la permission d'accéder à ce document."},
                        status=status.HTTP_403_FORBIDDEN)

    verification = get_object_or_404(AgentVerification, user_id=user_id)
    fichier = getattr(verification, champ)
    if not fichier:
        return Response({"detail": "Aucun document trouvé."}, status=404)

    ext = os.path.splitext(fichier.name)[1]  # la VRAIE extension (.jpg / .png / .pdf)
    return FileResponse(fichier.open(), as_attachment=False,
                        filename=f"{prefixe}_{user_id}{ext}")


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def download_piece_identite(request, user_id):
    return _servir_document(request, user_id, "piece_identite", "piece_identite")


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def download_carte_pro(request, user_id):
    return _servir_document(request, user_id, "carte_pro", "carte_pro")




class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"   # mutualise le budget login : anti brute-force gratuit

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Mot de passe modifié. Reconnectez-vous avec le nouveau mot de passe."},
            status=status.HTTP_200_OK,
        )