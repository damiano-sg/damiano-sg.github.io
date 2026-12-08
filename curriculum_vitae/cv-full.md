# Damiano Sgarbossa

[damiano-sgarbossa](https://www.linkedin.com/in/damiano-sgarbossa/) | [damiano-sg](https://github.com/damiano-sg) | [damiano_sga](https://x.com/damiano_sga) | **ORCID** [0000-0002-7878-6061](https://orcid.org/0000-0002-7878-6061) | [Google Scholar](https://scholar.google.com/citations?user=KLbJYOYAAAAJ&hl=en)\
**Link to my personal website:** [https://damiano-sg.github.io](https://damiano-sg.github.io) | **Email:** [damianosg96 (at) gmail.com](mailto:damianosg96@gmail.com)

## Professional Summary

**AI Scientist** and **PhD in Computational Biology** specializing in foundation models, discrete diffusion and **protein language models** for de novo antibody and protein design. End-to-end ownership spanning corpus engineering over hundreds of millions of sequences, distributed multi-GPU HPC training, leakage-audited evaluation benchmarks, and candidate generation pipelines feeding experimental screening. First-author publications in PNAS, PRX Life, Bioinformatics and eLife, with ICML and ICLR workshop honors.

## Experience

**AI Scientist: Botnar Institute of Immune Engineering (BIIE)** · Basel, Switzerland\
*DeepIR Team* · Jan 2026 – Present

- Engineered a leakage-audited corpus of hundreds of millions of protein and antibody sequences and ran multi-week distributed mid-training of an antibody-specialized protein language model (ESM-C) on multi-GPU HPC clusters.
- Removed memory and I/O bottlenecks on those datasets with an out-of-core SQLite-indexed data loader, packed variable-length FlashAttention training and fault-tolerant, resumable Slurm harnesses across A100 and GH200 nodes, delivering order-of-magnitude gains in training throughput.
- Built multi-GPU candidate generation pipelines and a repertoire-selection workbench with complete-linkage HCDR3 clustering, germline and numbering validation (IMGT/Chothia), humanness and developability filtering and AlphaFold3-based structural ranking, generating millions of antibody candidates and delivering filtered libraries to experimental colleagues, including a library assembled for yeast-display screening.
- Designed and evaluated conditional generative architectures for de novo antibody design, comparing models trained from scratch with pretrained backbones and parameter-efficient adaptation, and guided architecture selection through systematic controls and ablations.

**PhD in Computational and Quantitative Biology: EPFL** · Lausanne, Switzerland\
*Advisor: Anne-Florence Bitbol* · Apr 2021 – Jun 2025

- Specialization: Protein Language Models, Generative AI for Protein Design, State Space Models, Mechanistic Interpretability.
- Designed and trained large-scale Transformers and State Space Models (Mamba) on biological sequences across MLM, CLM, discrete diffusion and retrieval-augmented objectives (PyTorch, PyTorch Lightning, Hugging Face), producing open-source models including ProtMamba (alignment-free homology conditioning) and RAG-ESM (lightweight retrieval-augmented ESM-2).
- Developed differentiable sequence-pairing (DiffPALM) and iterative masked-sampling methods across large sequence and structural databases (UniProt, OAS, InterPro, PDB, SAbDab, DIPS, AFDB), improving protein-complex prediction by AlphaFold-Multimer and characterizing how MSA-based language models encode phylogenetic and co-evolutionary structure.
- Published 5 peer-reviewed papers (4 first or co-first author) in PNAS, Nature Communications, eLife, PRX Life and Bioinformatics, earning ICML and ICLR workshop honors and talks at international ML and structural biology venues.

**AI Research Intern: Absci** · New York City, USA\
*Supervisors: Simon Levine & Amir Shanehsazzadeh* · Jun 2024 – Aug 2024

- Led sequence-modeling workstreams to improve the in-house generative models for de novo antibody design, advancing antigen/epitope conditioning and CDR sequence sampling via discrete sequence diffusion.
- Built scalable ingestion and curation pipelines across public and proprietary antibody sequence databases and finetuned pretrained protein language models on internal repertoires to support generative antibody design workflows.

**Research Assistant: Venice Long Data Project** · Venice, Italy\
*Supervisor: Alessandro Codello* · Oct 2020 – Oct 2021

- Built early applied-NLP pipelines (Python, spaCy, NLTK, TF-IDF, BERT embeddings) and hierarchical-clustering document similarity networks over historical Venice Senate records, to study long-term social and economic trends [(venice-long-data.it)](https://venice-long-data.it).

## Education

**Doctoral studies (PhD):** École Polytechnique Fédérale de Lausanne (EPFL) · Lausanne, Switzerland\
*Doctoral school in Computational and Quantitative Biology – Advisor: Anne-Florence Bitbol* · Apr 2021 – Jun 2025

**University studies:** University of Padova · Padova, Italy\
*Master of Science in Physics – Final grade: 110/110 cum laude* · Oct 2018 – Oct 2020\
*Bachelor of Science in Physics – Final grade: 109/110* · Oct 2015 – Oct 2018

**Erasmus:** University of Heidelberg (Germany, Sep 2019 – Feb 2020)

## Selected publications

**RAG-ESM: Improving pretrained protein language models via sequence retrieval** | [link to paper](https://doi.org/10.1103/db1b-hy16) | [code: RAG-ESM](https://github.com/Bitbol-Lab/rag-esm)\
*Damiano Sgarbossa, Anne-Florence Bitbol*, PRX Life, 2025.

**ProtMamba: a homology-aware but alignment-free protein state space model** | [link to paper](https://doi.org/10.1093/bioinformatics/btaf348) | [code: ProtMamba](https://github.com/Bitbol-Lab/ProtMamba-ssm)\
*Damiano Sgarbossa\*, Cyril Malbranke\*, Anne-Florence Bitbol*, Bioinformatics, 2025.

**Pairing interacting protein sequences using masked language modeling** | [link to paper](https://doi.org/10.1073/pnas.2311887121) | [code: DiffPALM](https://github.com/Bitbol-Lab/DiffPALM)\
*Damiano Sgarbossa\*, Umberto Lupo\*, Anne-Florence Bitbol*, PNAS, 2023.

- Selected presentations: contributed talk, EMBO Workshop on Computational Structural Biology (2023); poster, NeurIPS MLSB Workshop (2022).

**Generative power of a protein language model trained on multiple sequence alignments** | [link to paper](https://doi.org/10.7554/eLife.79854) | [code: Iterative Masking](https://github.com/Bitbol-Lab/Iterative_masking)\
*Damiano Sgarbossa, Umberto Lupo, Anne-Florence Bitbol*, eLife, 2023.

**Protein language models trained on multiple sequence alignments learn phylogenetic relationships** | [link to paper](https://doi.org/10.1038/s41467-022-34032-y)\
*Umberto Lupo, Damiano Sgarbossa, Anne-Florence Bitbol*, Nature Communications, 2022.

## Honors & Awards

**Spotlight paper** at the ICLR MLGenX Workshop, Singapore (Apr 2025): *RAG-ESM: Improving pretrained protein language models via sequence retrieval*.

**Best paper award** at the ICML Workshop on Accessible and Efficient Foundation Models for Biological Discovery, Vienna (Jul 2024): *ProtMamba: a homology-aware but alignment-free protein state space model*.

**Contributed talk award** at the ICML Workshop on Computational Biology, Baltimore (Jul 2022): *Generative power of a protein language model trained on multiple sequence alignments*.

## Academic service & Mentorship

- Peer review: reviewer for machine learning and computational biology venues, including NeurIPS MLSB and ICML CompBio.
- Workshop organization: co-organizer, AMLD workshop on AI & the Molecular World at EPFL (2024, 2025).
- Mentorship and teaching (EPFL): supervised undergraduate research students; teaching assistant for the BSc third-year courses *Randomness and information in biological data* (Spring 2022, 2023) and *Dynamical systems in biology* (Fall 2021, 2022).

## Skills

**ML & Generative modeling:** Protein language models (ESM-2, ESM-C), Transformers, State Space Models (Mamba), Discrete diffusion, Masked & causal LM mid-training, PEFT (LoRA, cross-attention adapters), Contrastive learning (SigLIP), Retrieval-augmented generation (RAG), Mechanistic interpretability.

**Systems, HPC & Engineering:** Python, PyTorch, PyTorch Lightning, NumPy, Hugging Face, FlashAttention, Multi-GPU distributed training (A100, GH200), HPC/Slurm, SQLite out-of-core indexing, Docker, Git, Bash, Weights & Biases, conda-lock, Agile (Jira), LaTeX.

**Computational biology & Biologics:** De novo antibody and protein design, Antigen/epitope conditioning, VH/VL and CDR3 modeling, AlphaFold3 / AlphaFold-Multimer, Humanness and developability filtering, Germline and antibody numbering (IMGT, Chothia), Biological databases (UniProt, OAS, PDB, SAbDab, InterPro, AFDB).

**Languages:** Italian (Native), English (Fluent), French (Intermediate), Spanish (Intermediate), German (Basic).
