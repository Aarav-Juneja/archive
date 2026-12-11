rm -rf ./prod/
mkdir ./prod/
mkdir ./prod/dist

rm -rf dist/

bun run build
cp -r dist/* ./prod/dist
cp .env.production prod
cp package.json prod
cp index.js prod
cp start.sh prod

rm -rf index.js 
