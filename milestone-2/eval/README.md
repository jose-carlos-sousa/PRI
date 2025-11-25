# Running Evaluations

To evaluate, please make sure you first started the project in the milestone-2 directory.

```bash
./setup.sh
```

Run this to get the trec_eval repo:

```bash
make trec_eval
```

Then run the evaluation script with the following command in this directory:

```bash
./evaluate.sh config/queries config/qrels cards
```