import random,json
random.seed(43)
levels=[]
for n,total in [(3,128),(4,256),(5,512)]:
 N=n*n
 adj=[[j for j in range(N) if abs(i//n-j//n)+abs(i%n-j%n)==1] for i in range(N)]
 for k in range(1 if n==3 else 0,100):
  while True:
   a=[0]*N
   a[random.randrange(N)]=total
   for step in range(N-1):
    opts=[(i,j) for i in range(N) if a[i]>1 for j in adj[i] if not a[j]]
    if not opts:break
    i,j=random.choices(opts,[a[i]**random.uniform(.1,1) for i,j in opts])[0]
    a[i]=a[j]=a[i]//2
   if 0 not in a and a not in levels and len(set(a))>=4 and sum(a[i]==a[j] for i in range(N) for j in adj[i])<= (10 if n==3 else 14 if n==4 else 20):break
  levels.append(a)
# Generate a distinct first puzzle without changing the existing catalogue order.
# Its seed is independent of the other 299 puzzles.
random.seed(621)
n,N,total=3,9,128
adj=[[j for j in range(N) if abs(i//n-j//n)+abs(i%n-j%n)==1] for i in range(N)]
while True:
 a=[0]*N
 a[random.randrange(N)]=total
 for step in range(N-1):
  opts=[(i,j) for i in range(N) if a[i]>1 for j in adj[i] if not a[j]]
  if not opts:break
  i,j=random.choices(opts,[a[i]**random.uniform(.1,1) for i,j in opts])[0]
  a[i]=a[j]=a[i]//2
 if 0 not in a and a not in levels and len(set(a))>=4 and sum(a[i]==a[j] for i in range(N) for j in adj[i])<=10:break
levels.insert(0,a)
print(json.dumps(levels,separators=(',',':')))
