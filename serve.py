import json, urllib.request
from http.server import SimpleHTTPRequestHandler, HTTPServer
BASE='https://wmbhkrwmagwmpeuqrxxf.supabase.co'
PUB='sb_publishable_77O32YACaZ_u2WCCRjIDhg_rQWEwgOE'
SEC=open('/home/hatch/workspace/login/.secret').read().strip()
def call(method,path,headers,body=None):
    req=urllib.request.Request(BASE+path,method=method,headers=headers,
        data=json.dumps(body).encode() if body else None)
    for i in range(3):
        try:
            with urllib.request.urlopen(req,timeout=15) as r:
                data=r.read();return r.status,json.loads(data) if data else {}
        except urllib.error.HTTPError as e:
            return e.code,{}
        except Exception:
            if i==2:return 0,{}
class H(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def do_POST(self):
        if self.path=='/first':
            body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
            h={'apikey':SEC,'Authorization':'Bearer '+SEC,'Content-Type':'application/json'}
            st,d=call('GET','/auth/v1/admin/users?per_page=1000',h)
            u=[x for x in d.get('users',[]) if x['email']==body['login']+'@root.local'
               and (x.get('user_metadata',{}).get('must_change') or not x.get('last_sign_in_at'))]
            if not u: return self.reply(200,{'ok':False})
            st,_=call('PUT','/auth/v1/admin/users/'+u[0]['id'],h,
                {'password':body['password'],'user_metadata':{'must_change':False}})
            return self.reply(200,{'ok':st==200})
        if self.path!='/admin': return self.send_error(404)
        body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        st,me=call('GET','/auth/v1/user',{'apikey':PUB,'Authorization':self.headers.get('Authorization','')})
        if me.get('email')!='root@root.local': return self.reply(403,{'ok':False,'status':403})
        h={'apikey':SEC,'Authorization':'Bearer '+SEC,'Content-Type':'application/json'}
        if body['cmd']=='new':
            st,_=call('POST','/auth/v1/admin/users',h,
                {'email':body['login']+'@root.local','password':body['password'],'email_confirm':True,'user_metadata':{'must_change':True}})
            return self.reply(200,{'ok':st==200,'status':st})
        st,d=call('GET','/auth/v1/admin/users?per_page=1000',h)
        u=[x for x in d.get('users',[]) if x['email']==body['login']+'@root.local']
        if not u: return self.reply(200,{'ok':False,'status':404})
        st,_=call('DELETE','/auth/v1/admin/users/'+u[0]['id'],h)
        self.reply(200,{'ok':st==200,'status':st})
    def reply(self,code,obj):
        data=json.dumps(obj).encode()
        self.send_response(code);self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(data)));self.end_headers()
        self.wfile.write(data)
HTTPServer(('127.0.0.1',8080),H).serve_forever()
