from rest_framework.routers import DefaultRouter
from .views import AlerteViewSet, BienViewSet, NotificationViewSet, LocalisationViewSet, FavoriViewSet, AvisViewSet, QuartierGuideViewSet, RendezVousViewSet, ReservationViewSet, DisponibiliteViewSet

router = DefaultRouter()
router.register(r'biens', BienViewSet)
router.register(r'localisations', LocalisationViewSet)
router.register(r'favoris', FavoriViewSet, basename='favoris')
router.register(r'avis', AvisViewSet, basename='avis')
router.register(r'rendez-vous', RendezVousViewSet, basename='rendezvous')
router.register(r'quartiers', QuartierGuideViewSet, basename='quartiers')
router.register(r'alertes', AlerteViewSet, basename='alertes')
router.register(r"notifications", NotificationViewSet, basename="notifications")
router.register(r'disponibilites', DisponibiliteViewSet, basename='disponibilites')
router.register(r'reservations', ReservationViewSet, basename='reservations')

urlpatterns = router.urls