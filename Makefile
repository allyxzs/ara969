.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara969 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara969 demo

grafico:
	./bin/ara969 grafico assets/grafico.svg

serve:
	./bin/ara969 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara969 grafico /tmp/ara969-grafico-check.svg
	diff assets/grafico.svg /tmp/ara969-grafico-check.svg
	./bin/ara969 demo > /dev/null
	./bin/ara969 analisar exemplo/grade.json > /dev/null

clean:
	rm -rf node_modules dist
