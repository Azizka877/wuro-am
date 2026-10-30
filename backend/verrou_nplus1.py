from django.test import RequestFactory
from django.test.utils import CaptureQueriesContext
from django.db import connection
from rest_framework.test import force_authenticate
from django.contrib.auth import get_user_model
from biens.views import BienViewSet

User = get_user_model()
user = User.objects.first()
print('UTILISATEUR:', user)

factory = RequestFactory(HTTP_HOST='127.0.0.1')
req = factory.get('/api/biens/')
force_authenticate(req, user=user)
view = BienViewSet.as_view({'get': 'list'})

with CaptureQueriesContext(connection) as ctx:
    resp = view(req)
    resp.render()

n = len(resp.data.get('results', resp.data)) if isinstance(resp.data, dict) else len(resp.data)
print('BIENS RECUS:', n)
print('REQUETES SQL:', len(ctx.captured_queries))

found = any('est_favori_user' in q['sql'] for q in ctx.captured_queries)
print('annotation presente (toutes requetes):', found)
if len(ctx.captured_queries) > 1:
    print('requete principale (index 1) avec annotation:', 'est_favori_user' in ctx.captured_queries[1]['sql'])

print('--- detail des requetes ---')
for i, q in enumerate(ctx.captured_queries):
    print(i, q['sql'][:110].replace('\n', ' '))