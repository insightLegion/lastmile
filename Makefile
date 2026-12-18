CC      ?= gcc
CFLAGS  ?= -std=c11 -O2 -Wall -Wextra -pedantic
SRC     := src/mem.c src/graph.c src/heap.c src/dsu.c src/mst.c src/tsp.c

lastmile: $(SRC) src/main.c src/lastmile.h
	$(CC) $(CFLAGS) -o $@ $(SRC) src/main.c -lm

# Address and undefined-behaviour sanitizers catch bad pointers and leaks.
test: $(SRC) tests/test.c src/lastmile.h
	$(CC) -std=c11 -g -O1 -Wall -Wextra -fsanitize=address,undefined -o tests/test_bin $(SRC) tests/test.c -lm
	./tests/test_bin
	node tests/web.test.mjs

demo: lastmile
	./lastmile data/india_hubs.txt --start Nagpur

bench: lastmile
	./lastmile --bench | tee results/bench.csv

clean:
	rm -f lastmile tests/test_bin

.PHONY: test demo bench clean
