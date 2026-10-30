import django_filters
from django.db.models import Q
from .models import Bien

class BienFilter(django_filters.FilterSet):
    prix_min = django_filters.NumberFilter(field_name='prix', lookup_expr='gte')
    prix_max = django_filters.NumberFilter(field_name='prix', lookup_expr='lte')
    surface_min = django_filters.NumberFilter(field_name='surface', lookup_expr='gte')
    surface_max = django_filters.NumberFilter(field_name='surface', lookup_expr='lte')
    ville = django_filters.CharFilter(field_name='localisation__ville', lookup_expr='iexact')
    quartier = django_filters.CharFilter(field_name='localisation__quartier', lookup_expr='iexact')
    search = django_filters.CharFilter(method='filter_search')
    type_transaction = django_filters.CharFilter(field_name='type_transaction')
        
    class Meta:
        model = Bien
        fields = ['type_bien', 'status', 'chambres', 'ville', 'type_transaction']

    def filter_search(self, queryset, name, value):
        if not value:
            return queryset
        return queryset.filter(
            Q(titre__icontains=value) | 
            Q(description__icontains=value) |
            Q(localisation__ville__icontains=value) |
            Q(localisation__quartier__icontains=value)
        )