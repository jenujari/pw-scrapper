.PHONY: dev build-prod run-prod docker-push

dev:
	docker compose -f dev.docker-compose.yaml up --build

build-prod:
	docker build -f prod.dockerfile -t pw_scrappy:prod .

run-prod:
	docker run -d -p 4848:4848 --name pw_scrappy_prod pw_scrappy:prod

docker-push:
	docker tag pw_scrappy:prod jhon5456/pw-scrappy:0.1.2
	docker push jhon5456/pw-scrappy:0.1.2