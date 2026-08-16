from rest_framework.routers import DefaultRouter
from .views import BienViewSet, LocalisationViewSet, FavoriViewSet, AvisViewSet

router = DefaultRouter()
router.register(r'biens', BienViewSet)
router.register(r'localisations', LocalisationViewSet)
router.register(r'favoris', FavoriViewSet, basename='favoris')
router.register(r'avis', AvisViewSet, basename='avis')

urlpatterns = router.urls