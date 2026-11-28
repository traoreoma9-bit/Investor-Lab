"""Lecteur RSS/Atom à la demande, limité aux domaines institutionnels autorisés."""
from __future__ import annotations
import ipaddress, socket, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, HTTPRedirectHandler, build_opener

ALLOWED_FEED_DOMAINS={"bceao.int","brvm.org","umoatitres.org","amf-umoa.org","afdb.org","imf.org","worldbank.org","gouv.ci","economie-ivoirienne.ci","anstat.ci","ecowas.int","uemoa.int"}
MAX_BYTES=1_000_000
class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl): return None

def validate_feed_url(url):
    if not isinstance(url,str) or len(url)>1000: raise ValueError("URL de flux invalide.")
    p=urlparse(url.strip()); host=(p.hostname or "").lower().rstrip(".")
    if p.scheme!="https" or not host or p.username or p.password or p.port not in (None,443) or p.fragment:
        raise ValueError("Le flux doit être une URL HTTPS standard sans identifiants ni fragment.")
    if not any(host==d or host.endswith("."+d) for d in ALLOWED_FEED_DOMAINS):
        raise ValueError("Domaine non autorisé : utilise un flux institutionnel.")
    return url.strip()

def _name(tag): return tag.rsplit("}",1)[-1].lower()
def _text(parent,key):
    for child in parent:
        if _name(child.tag)==key:
            value = (child.attrib.get("href") or child.text or "") if key=="link" else (child.text or "")
            return value.strip()
    return ""

def _date(value):
    if not value: return None
    try:
        d=parsedate_to_datetime(value)
    except (TypeError,ValueError,OverflowError):
        try: d=datetime.fromisoformat(value.replace("Z","+00:00"))
        except (TypeError,ValueError,OverflowError): return None
    if d.tzinfo is None: d=d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc).isoformat()

def parse_feed_bytes(data,feed_url):
    if not isinstance(data,bytes) or len(data)>MAX_BYTES: raise ValueError("Flux trop volumineux ou invalide.")
    try: root=ET.fromstring(data)
    except ET.ParseError as exc: raise ValueError("Flux RSS/Atom XML invalide.") from exc
    channel=next((x for x in root if _name(x.tag)=="channel"),root)
    title=_text(channel,"title") or urlparse(feed_url).hostname or "Flux"
    items=[]
    for node in channel:
        if _name(node.tag) not in {"item","entry"}: continue
        headline=_text(node,"title"); link=_text(node,"link")
        if not headline or not link: continue
        p=urlparse(link)
        if p.scheme!="https" or not p.hostname: continue
        published=_text(node,"pubdate") or _text(node,"published") or _text(node,"updated") or _text(node,"date")
        items.append({"title":headline[:300],"url":link[:1500],"published_at":_date(published)})
        if len(items)>=20: break
    return {"feed_title":title[:180],"feed_url":feed_url,"items":items}

def _public_dns(host):
    try: records=socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)
    except OSError as exc: raise ValueError("Domaine du flux inaccessible.") from exc
    if not records: raise ValueError("Domaine sans adresse.")
    for row in records:
        if not ipaddress.ip_address(row[4][0]).is_global: raise ValueError("Adresse réseau non publique refusée.")

def fetch_one_feed(url):
    url=validate_feed_url(url); _public_dns(urlparse(url).hostname or "")
    req=Request(url,headers={"User-Agent":"InvestorLab-NewsReader/1.0","Accept":"application/rss+xml, application/atom+xml, application/xml, text/xml"})
    try:
        with build_opener(_NoRedirect()).open(req,timeout=8) as response:
            if response.status!=200: raise ValueError("Réponse HTTP inattendue.")
            data=response.read(MAX_BYTES+1)
            ctype=response.headers.get("Content-Type","").lower()
    except HTTPError as exc: raise ValueError(f"Flux HTTP {exc.code}.") from exc
    except (URLError,TimeoutError,OSError) as exc: raise ValueError("Flux inaccessible ou délai dépassé.") from exc
    if len(data)>MAX_BYTES: raise ValueError("Flux trop volumineux.")
    if ctype and not any(x in ctype for x in ("xml","rss","atom","text/plain","octet-stream")): raise ValueError("Réponse non XML/RSS.")
    return parse_feed_bytes(data,url)

def refresh_news_feeds(urls):
    if not isinstance(urls,list) or not 1<=len(urls)<=10: raise ValueError("Fournis de 1 à 10 flux.")
    feeds=[]; errors=[]; seen=set()
    for url in urls:
        try:
            feed=fetch_one_feed(url); feed["items"]=[x for x in feed["items"] if not (x["url"] in seen or seen.add(x["url"]))]
            feeds.append(feed)
        except ValueError as exc: errors.append({"feed_url":str(url)[:1000],"error":str(exc)})
    items=[x for f in feeds for x in f["items"]]
    items.sort(key=lambda x:x.get("published_at") or "",reverse=True)
    return {"retrieved_at":datetime.now(timezone.utc).isoformat(),"feeds_checked":len(urls),"feeds_ok":len(feeds),"feeds":feeds,"items":items[:100],"errors":errors,"content_policy":"Titres, dates et liens uniquement ; aucun corps d'article.","limitations":["Actualisation manuelle uniquement.","Serveur backend et flux accessibles nécessaires.","Les titres ne sont ni des cours ni une analyse vérifiée."]}
