import type { ExamPaper, SampleSourcePreset } from '../types/exam';

export const DEFAULT_SAMPLE_PAPER: ExamPaper = {
  id: 'sample-cs301-os',
  courseCode: 'CS301',
  courseTitle: 'Operating Systems',
  semesterLabel: 'End Semester Examination · Semester V',
  difficulty: 'undergraduate',
  durationMinutes: 180,
  totalMarks: 75,
  generalInstructions: [
    'Attempt all five long-answer questions. Each question carries 15 marks.',
    'Use clear section headings, state assumptions explicitly, and draw clean schematic tables or state diagrams where applicable.',
    'Click "Show Answer" on any question to reveal the university marking scheme and full model solution for self-evaluation.',
  ],
  createdAt: '2026-11-28T10:00:00.000Z',
  sourceExcerpt:
    'CS301 Operating Systems Syllabus: Unit 1 Process Management & CPU Scheduling; Unit 2 Concurrency, Deadlocks & Banker’s Algorithm; Unit 3 Virtual Memory, Demand Paging & Page Replacement; Unit 4 File Systems & Disk Scheduling.',
  notes: [
    {
      id: 'cs301-note-1',
      unitTitle: 'Unit 1: Process Management & CPU Scheduling',
      summary:
        'Covers process lifecycle transitions, Process Control Block (PCB) architecture, context-switch overhead, and comparative analysis of preemptive vs. non-preemptive CPU scheduling disciplines.',
      keyConcepts: [
        {
          term: 'Process Control Block (PCB)',
          explanation:
            'Kernel data structure preserving process state, program counter, CPU registers, scheduling priority, memory-management pointers, and open file descriptors across context switches.',
        },
        {
          term: 'Convoy Effect',
          explanation:
            'Phenomenon in First-Come First-Served (FCFS) scheduling where multiple short I/O-bound processes wait behind a single long CPU-bound process, inflating average waiting time and lowering I/O utilization.',
        },
        {
          term: 'Multi-Level Feedback Queue (MLFQ)',
          explanation:
            'Adaptive scheduler that demotes CPU-intensive jobs to lower-priority queues with larger time quanta while prioritizing interactive I/O-bound jobs, using periodic priority boosting to prevent starvation.',
        },
      ],
      formulasOrFrameworks: [
        'Turnaround Time (TAT) = Completion Time - Arrival Time',
        'Waiting Time (WT) = Turnaround Time - Burst Time',
        'Response Ratio (HRRN) = (Waiting Time + Service Time) / Service Time',
      ],
      highYieldTakeaways: [
        'Always contrast average waiting time, response time, and starvation risk when comparing Round Robin, SRTF, and MLFQ.',
        'Specify time-quantum selection trade-offs: too small increases context-switch overhead; too large degenerates Round Robin into FCFS.',
      ],
      relatedQuestionNumbers: [1],
    },
    {
      id: 'cs301-note-2',
      unitTitle: 'Unit 2: Synchronization & Deadlock Handling',
      summary:
        'Focuses on critical section requirements (mutual exclusion, progress, bounded waiting), semaphore/monitor semantics, Coffman deadlock conditions, and Banker’s safety verification.',
      keyConcepts: [
        {
          term: 'Four Necessary Coffman Conditions',
          explanation:
            'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait must all hold simultaneously for a deadlock to occur.',
        },
        {
          term: 'Safe State vs. Unsafe State',
          explanation:
            'A state is safe if there exists at least one execution sequence allowing every process to acquire its maximum declared resources and complete. Every deadlocked state is unsafe, though not every unsafe state inevitably deadlocks.',
        },
        {
          term: 'Priority Inversion',
          explanation:
            'Occurs when a high-priority thread waits on a lock held by a low-priority thread preempted by a medium-priority thread; mitigated via Priority Inheritance Protocol.',
        },
      ],
      formulasOrFrameworks: [
        'Need[i, j] = Max[i, j] - Allocation[i, j]',
        'Safety Check: Find i where Finish[i] == false AND Need[i] <= Work; then Work = Work + Allocation[i]',
      ],
      highYieldTakeaways: [
        'When tracing Banker’s Algorithm in an end-semester exam, show the Need matrix explicitly and update the Work vector step by step.',
        'Distinguish clearly between deadlock prevention (structural elimination of one Coffman condition) and deadlock avoidance (dynamic safe-state check).',
      ],
      relatedQuestionNumbers: [2],
    },
    {
      id: 'cs301-note-3',
      unitTitle: 'Unit 3: Virtual Memory & Page Replacement',
      summary:
        'Examines multi-level paging, Translation Lookaside Buffer (TLB) effective access time, demand paging fault handling, Belady’s Anomaly, and thrashing mitigation via the Working Set model.',
      keyConcepts: [
        {
          term: 'Translation Lookaside Buffer (TLB)',
          explanation:
            'High-speed associative hardware cache mapping virtual page numbers to physical frame numbers to avoid extra memory accesses during address translation.',
        },
        {
          term: 'Belady’s Anomaly',
          explanation:
            'Counter-intuitive behavior in non-stack replacement algorithms such as FIFO where allocating more physical frames results in a higher page fault count for certain reference strings.',
        },
        {
          term: 'Thrashing & Working Set Model',
          explanation:
            'Thrashing occurs when total active working sets exceed available physical frames, causing continuous paging and collapsing CPU utilization. Resolved by suspending processes or enforcing Page-Fault Frequency (PFF) bounds.',
        },
      ],
      formulasOrFrameworks: [
        'EAT (with TLB) = alpha * (t_TLB + t_mem) + (1 - alpha) * (t_TLB + 2 * t_mem)',
        'EAT (with Page Fault rate p) = (1 - p) * t_mem + p * t_page_fault_service',
      ],
      highYieldTakeaways: [
        'Show the complete frame-by-frame table and clearly mark hits vs. faults when evaluating LRU, Optimal, and FIFO.',
        'Always mention why LRU and Optimal satisfy the stack inclusion property and are therefore immune to Belady’s Anomaly.',
      ],
      relatedQuestionNumbers: [3, 4],
    },
    {
      id: 'cs301-note-4',
      unitTitle: 'Unit 4: File Systems & Storage Architecture',
      summary:
        'Details inode-based indexed allocation, directory implementation, journaling crash consistency (WAL), and disk arm scheduling policies (SCAN, C-SCAN, LOOK).',
      keyConcepts: [
        {
          term: 'UNIX Indexed Inode Structure',
          explanation:
            'Combines direct block pointers for fast small-file lookup with single, double, and triple indirect pointers to scale smoothly to multi-gigabyte files without contiguous external fragmentation.',
        },
        {
          term: 'Metadata Journaling (Write-Ahead Logging)',
          explanation:
            'Records pending file-system metadata transactions sequentially into a circular journal before applying in-place updates, enabling fast crash recovery without full fsck volume scans.',
        },
      ],
      formulasOrFrameworks: [
        'Max File Size = (Direct + P + P^2 + P^3) * BlockSize, where P = BlockSize / PointerSize',
      ],
      highYieldTakeaways: [
        'Contrast contiguous, linked, and indexed allocation along four dimensions: sequential access, random access, fragmentation, and pointer overhead.',
        'Include write-ahead commit sequence (TxBegin -> Journal Write -> TxCommit -> Checkpoint) when explaining journaling.',
      ],
      relatedQuestionNumbers: [5],
    },
  ],
  questions: [
    {
      id: 'cs301-q1',
      number: 1,
      unit: 'Unit 1: Process Management & CPU Scheduling',
      bloomLevel: 'Analysis & Synthesis',
      totalMarks: 15,
      estimatedMinutes: 30,
      questionText:
        'Critically evaluate the design of a Multi-Level Feedback Queue (MLFQ) CPU scheduler in comparison to Shortest Remaining Time First (SRTF) and Round Robin (RR). Explain how MLFQ balances interactive responsiveness with high throughput while preventing starvation.',
      subParts: [
        '(a) Explain the core scheduling rules of MLFQ and illustrate how jobs migrate across priority queues.',
        '(b) Compare MLFQ, SRTF, and RR on turnaround time, response time, starvation risk, and implementation overhead.',
        '(c) Analyze the role of time-quantum selection in Round Robin and priority boosting in MLFQ.',
      ],
      markingScheme: [
        {
          id: 'cs301-q1-ms1',
          step: 'MLFQ Architecture & Queue Migration Rules',
          marks: 5,
          expectation:
            'Clearly states all core MLFQ rules (higher priority runs first, new jobs enter top queue, demotion on quantum exhaustion, retention on early I/O yield) with a clean schematic.',
        },
        {
          id: 'cs301-q1-ms2',
          step: 'Structured Comparative Analysis (MLFQ vs. SRTF vs. RR)',
          marks: 5,
          expectation:
            'Evaluates turnaround time, response time, starvation risk, and practical predictability (SRTF requires unknowable future burst length).',
        },
        {
          id: 'cs301-q1-ms3',
          step: 'Priority Boosting & Gaming Prevention',
          marks: 3,
          expectation:
            'Explains how periodic priority boost solves starvation and how cumulative allotment accounting stops I/O-gaming attacks.',
        },
        {
          id: 'cs301-q1-ms4',
          step: 'Time-Quantum Trade-Offs in Round Robin',
          marks: 2,
          expectation:
            'Quantitatively explains extremes: tiny quantum inflates context-switch overhead; excessive quantum collapses RR into FCFS.',
        },
      ],
      answerSections: [
        {
          heading: 'Part (a): Multi-Level Feedback Queue Architecture & Rules',
          content:
            'A Multi-Level Feedback Queue (MLFQ) uses multiple distinct ready queues ordered from highest priority (short time quantum) to lowest priority (longer time quantum). Unlike static priority schedulers, MLFQ dynamically infers job behavior from observed execution history without requiring prior knowledge of CPU burst lengths.',
          keyPoints: [
            'Rule 1 (Priority Precedence): If Priority(A) > Priority(B), process A executes.',
            'Rule 2 (Intra-Queue Sharing): If Priority(A) == Priority(B), processes share the CPU via Round Robin using that queue’s time quantum.',
            'Rule 3 (Initial Placement): Every newly arriving job enters the topmost priority queue, guaranteeing fast initial response for interactive tasks.',
            'Rule 4 (Dynamic Demotion): Once a job consumes its full time allotment at a given level (across one or multiple yields), it is demoted one priority level downward.',
            'Rule 5 (Priority Boost): After a configured epoch S, all jobs in the system are moved back to the topmost queue.',
          ],
          formulaOrDiagram:
            '[Top Queue Q0: q = 8ms]  --> Interactive / New Jobs (High Priority)\n        |  (exhausts allotment)\n        v\n[Mid Queue Q1: q = 16ms] --> Moderate CPU Jobs\n        |  (exhausts allotment)\n        v\n[Low Queue Q2: FCFS/32ms]--> Long Batch Jobs  ---(Every Epoch S: Priority Boost to Q0)---^',
        },
        {
          heading: 'Part (b): Comparative Evaluation of MLFQ, SRTF, and Round Robin',
          content:
            'Each scheduling discipline optimizes a different operational metric. SRTF is provably optimal for minimizing average waiting and turnaround times, but it cannot be implemented faithfully in general-purpose kernels because exact future CPU burst durations are unknown and long jobs can suffer indefinite starvation.',
          keyPoints: [
            'Turnaround Time: SRTF is theoretically optimal; MLFQ approximates SRTF by letting short jobs finish rapidly in top queues; RR suffers higher turnaround when bursts are equal-length.',
            'Response Time: RR and MLFQ deliver strong interactive responsiveness; SRTF delays long jobs whenever shorter arrivals preempt them.',
            'Starvation Risk: High in SRTF; eliminated in RR; prevented in MLFQ via periodic priority boosts.',
            'Overhead: SRTF requires burst estimation (exponential averaging); RR has minimal state; MLFQ requires per-queue accounting and tuning of queue count, quanta, and boost interval.',
          ],
        },
        {
          heading: 'Part (c): Time-Quantum Selection & Starvation / Gaming Mitigation',
          content:
            'In Round Robin, choosing the time quantum q involves a direct trade-off between interactivity and CPU efficiency. If q approaches the context-switch duration c, overhead c / (q + c) wastes a large share of CPU cycles. Conversely, if q exceeds the burst lengths of most jobs, Round Robin degenerates into FCFS and reintroduces the convoy effect. Practical kernels set q so roughly 80% of CPU bursts complete within one quantum.',
          keyPoints: [
            'Starvation Prevention: Periodic priority boosting ensures batch jobs stuck in Q2 receive CPU time and allows jobs that transition from CPU-bound to interactive to regain responsiveness.',
            'Anti-Gaming Accounting: Tracking total CPU time consumed at a priority level—rather than resetting the timer on every I/O yield—prevents malicious processes from issuing a 1ms I/O call right before quantum expiry to monopolize the top queue.',
          ],
        },
      ],
      examinerTips: [
        'Examiners award high marks when you explicitly distinguish between resetting the time slice on I/O yield (vulnerable to gaming) versus tracking cumulative allotment per level.',
        'Include the simple three-queue ASCII diagram with increasing time quanta (e.g., 8ms -> 16ms -> 32ms) and the boost arrow back to Q0.',
      ],
    },
    {
      id: 'cs301-q2',
      number: 2,
      unit: 'Unit 2: Synchronization & Deadlock Handling',
      bloomLevel: 'Application & Verification',
      totalMarks: 15,
      estimatedMinutes: 30,
      questionText:
        'Differentiate between Deadlock Prevention and Deadlock Avoidance. Using Banker’s Algorithm, determine whether the system snapshot below is in a safe state and whether an immediate request of (1, 0, 2) from Process P1 should be granted.',
      subParts: [
        '(a) State the four Coffman conditions and explain how Deadlock Prevention breaks at least two of them in practice.',
        '(b) Given Available = (3, 3, 2) and Allocation / Max matrices for P0–P4: P0 Alloc(0,1,0) Max(7,5,3); P1 Alloc(2,0,0) Max(3,2,2); P2 Alloc(3,0,2) Max(9,0,2); P3 Alloc(2,1,1) Max(2,2,2); P4 Alloc(0,0,2) Max(4,3,3), compute the Need matrix and determine a valid safe sequence.',
        '(c) Evaluate if Request1 = (1, 0, 2) from P1 can be granted immediately using the Resource-Request algorithm.',
      ],
      markingScheme: [
        {
          id: 'cs301-q2-ms1',
          step: 'Coffman Conditions & Prevention vs. Avoidance Distinction',
          marks: 4,
          expectation:
            'Lists all four Coffman conditions accurately, contrasts static structural prevention against dynamic safe-state avoidance, and gives two concrete prevention techniques.',
        },
        {
          id: 'cs301-q2-ms2',
          step: 'Accurate Need Matrix Computation',
          marks: 3,
          expectation:
            'Computes Need = Max - Allocation for all five processes P0 through P4 with zero arithmetic errors.',
        },
        {
          id: 'cs301-q2-ms3',
          step: 'Step-by-Step Safety Algorithm Trace',
          marks: 4,
          expectation:
            'Shows Work vector progression at each step and identifies a valid safe sequence such as <P1, P3, P4, P2, P0>.',
        },
        {
          id: 'cs301-q2-ms4',
          step: 'Resource-Request Evaluation for P1 = (1, 0, 2)',
          marks: 4,
          expectation:
            'Verifies Request1 <= Need1 and Request1 <= Available, simulates tentative allocation, re-runs safety check, and concludes request is safely grantable.',
        },
      ],
      answerSections: [
        {
          heading: 'Part (a): Coffman Conditions & Prevention vs. Avoidance',
          content:
            'A deadlock occurs only if four necessary conditions hold concurrently: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, and (4) Circular Wait. Deadlock Prevention imposes static resource-acquisition rules that make at least one condition impossible, whereas Deadlock Avoidance requires a priori maximum resource declarations and dynamically checks every allocation to keep the system inside a safe state.',
          keyPoints: [
            'Breaking Circular Wait (most practical): Impose a strict total ordering on all lock/resource types and require processes to acquire locks strictly in ascending order.',
            'Breaking Hold and Wait: Require a process to request all needed resources atomically before execution, or release all currently held resources before issuing a new request (reduces resource utilization and risks starvation).',
          ],
        },
        {
          heading: 'Part (b): Need Matrix & Initial Safe Sequence',
          content:
            'Using Need[i] = Max[i] - Allocation[i], we construct the Need matrix and trace the Safety Algorithm starting with Work = Available = (3, 3, 2).',
          formulaOrDiagram:
            'Process | Allocation |   Max   |  Need (Max - Alloc)\n--------|------------|---------|--------------------\n  P0    |  0  1  0   | 7  5  3 |   7  4  3\n  P1    |  2  0  0   | 3  2  2 |   1  2  2\n  P2    |  3  0  2   | 9  0  2 |   6  0  0\n  P3    |  2  1  1   | 2  2  2 |   0  1  1\n  P4    |  0  0  2   | 4  3  3 |   4  3  1\n\nSafety Trace (Initial Work = 3, 3, 2):\n1. P1: Need(1,2,2) <= (3,3,2) -> Finish[P1]=T, Work = (3,3,2)+(2,0,0) = (5,3,2)\n2. P3: Need(0,1,1) <= (5,3,2) -> Finish[P3]=T, Work = (5,3,2)+(2,1,1) = (7,4,3)\n3. P4: Need(4,3,1) <= (7,4,3) -> Finish[P4]=T, Work = (7,4,3)+(0,0,2) = (7,4,5)\n4. P2: Need(6,0,0) <= (7,4,5) -> Finish[P2]=T, Work = (7,4,5)+(3,0,2) = (10,4,7)\n5. P0: Need(7,4,3) <= (10,4,7)-> Finish[P0]=T, Work = (10,4,7)+(0,1,0) = (10,5,7)\nResult: SAFE STATE with sequence <P1, P3, P4, P2, P0>.',
        },
        {
          heading: 'Part (c): Evaluating Request1 = (1, 0, 2) from P1',
          content:
            'First check the two preconditions: Request1 (1,0,2) <= Need1 (1,2,2) holds true, and Request1 (1,0,2) <= Available (3,3,2) also holds true. Next, tentatively update the state and verify safety.',
          formulaOrDiagram:
            'Tentative State after granting P1 (1, 0, 2):\n  Available  = (3,3,2) - (1,0,2) = (2, 3, 0)\n  Alloc[P1]  = (2,0,0) + (1,0,2) = (3, 0, 2)\n  Need[P1]   = (1,2,2) - (1,0,2) = (0, 2, 0)\n\nRe-run Safety Check (Work = 2, 3, 0):\n1. P1: Need(0,2,0) <= (2,3,0) -> Work = (5, 3, 2)\n2. P3: Need(0,1,1) <= (5,3,2) -> Work = (7, 4, 3)\n3. P4: Need(4,3,1) <= (7,4,3) -> Work = (7, 4, 5)\n4. P0: Need(7,4,3) <= (7,4,5) -> Work = (7, 5, 5)\n5. P2: Need(6,0,0) <= (7,5,5) -> Work = (10, 5, 7)\nConclusion: Safe sequence <P1, P3, P4, P0, P2> exists -> GRANT IMMEDIATELY.',
        },
      ],
      examinerTips: [
        'Never skip checking both Request <= Need and Request <= Available before building the tentative state; graders specifically look for both preconditions.',
        'If multiple valid safe sequences exist (e.g., <P1, P3, P4, P0, P2> or <P1, P3, P4, P2, P0>), clearly state one valid sequence and verify every vector comparison.',
      ],
    },
    {
      id: 'cs301-q3',
      number: 3,
      unit: 'Unit 3: Virtual Memory & Page Replacement',
      bloomLevel: 'Quantitative Analysis',
      totalMarks: 15,
      estimatedMinutes: 30,
      questionText:
        'Explain the address translation pipeline in a two-level paged virtual memory system backed by a TLB. Calculate the Effective Access Time (EAT) under a TLB hit ratio of 92% and compare FIFO, LRU, and Optimal page replacement on a given reference string.',
      subParts: [
        '(a) Draw and explain the virtual-to-physical address translation flow with TLB hit and TLB miss paths in a two-level page table.',
        '(b) Compute EAT if TLB lookup takes 10 ns, main memory access takes 100 ns, and the TLB hit ratio is 92% (assume zero page faults).',
        '(c) For the reference string 7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2 with 3 frames, compare total page faults for FIFO, LRU, and Optimal.',
      ],
      markingScheme: [
        {
          id: 'cs301-q3-ms1',
          step: 'Two-Level Paging & TLB Translation Pipeline',
          marks: 4,
          expectation:
            'Splits virtual address into outer page directory index, inner page table index, and offset; distinguishes single memory access on TLB hit vs. 3 memory accesses on TLB miss.',
        },
        {
          id: 'cs301-q3-ms2',
          step: 'Effective Access Time (EAT) Formula & Calculation',
          marks: 3,
          expectation:
            'Applies two-level EAT formula correctly: 0.92*(10+100) + 0.08*(10+300) = 126 ns.',
        },
        {
          id: 'cs301-q3-ms3',
          step: 'Page Replacement Traces (FIFO, LRU, Optimal)',
          marks: 6,
          expectation:
            'Shows clear frame evolution and exact fault counts (FIFO = 10, LRU = 9, Optimal = 7) for the 13-reference string.',
        },
        {
          id: 'cs301-q3-ms4',
          step: 'Stack Property & Belady’s Anomaly Explanation',
          marks: 2,
          expectation:
            'Notes that LRU and Optimal satisfy the stack inclusion property and never exhibit Belady’s Anomaly, unlike FIFO.',
        },
      ],
      answerSections: [
        {
          heading: 'Part (a): Two-Level Paged Address Translation with TLB',
          content:
            'A flat single-level page table for a 32-bit or 64-bit address space wastes contiguous RAM on unallocated virtual regions. Hierarchical two-level paging partitions the virtual page number into an Outer Directory Index (p1) and Inner Table Index (p2), followed by the Byte Offset (d).',
          formulaOrDiagram:
            'Virtual Address: [ p1 (Outer Dir) | p2 (Inner Table) | d (Offset) ]\n\n1. Lookup (p1, p2) in associative TLB:\n   - TLB HIT  -> Frame f returned directly -> Access RAM[f || d] (1 memory access)\n   - TLB MISS -> Walk Outer Dir in RAM (mem #1) -> Walk Inner Table (mem #2)\n              -> Load Frame f into TLB -> Access RAM[f || d] (3 memory accesses total)',
        },
        {
          heading: 'Part (b): Effective Access Time Calculation',
          content:
            'With a two-level page table, a TLB hit requires TLB lookup plus 1 memory access (10 + 100 = 110 ns). A TLB miss requires TLB lookup plus 2 page-table memory walks plus 1 data memory access (10 + 3 * 100 = 310 ns).',
          formulaOrDiagram:
            'EAT = alpha * (t_TLB + t_mem) + (1 - alpha) * (t_TLB + 3 * t_mem)\n    = 0.92 * (10 + 100) + 0.08 * (10 + 300)\n    = 0.92 * 110 + 0.08 * 310\n    = 101.2 + 24.8\n    = 126.0 ns',
        },
        {
          heading: 'Part (c): Page Replacement Comparison (3 Frames)',
          content:
            'Evaluating reference string: 7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2 (length = 13) with 3 initially empty physical frames:',
          keyPoints: [
            'FIFO (10 Page Faults): Evicts oldest loaded page regardless of recency. Faults occur on: 7, 0, 1, 2 (evict 7), 3 (evict 0), 0 (evict 1), 4 (evict 2), 2 (evict 3), 3 (evict 0), 0 (evict 4). Hits on: 0 (5th), 3 (12th), 2 (13th).',
            'LRU (9 Page Faults): Evicts least recently used page. Faults occur on: 7, 0, 1, 2 (evict 7), 3 (evict 1), 4 (evict 2), 2 (evict 3), 3 (evict 0), 0 (evict 4). Hits on: 0 (5th), 0 (7th), 3 (12th), 2 (13th).',
            'Optimal (7 Page Faults): Evicts page used farthest in the future. Faults occur on: 7, 0, 1, 2 (evict 7), 3 (evict 1), 4 (evict 3), 3 (evict 4). Remaining 6 accesses are hits.',
            'Inclusion Property: Both LRU and Optimal guarantee that pages resident with k frames are always a subset of pages resident with k+1 frames, proving immunity to Belady’s Anomaly.',
          ],
        },
      ],
      examinerTips: [
        'Watch out for single-level vs. two-level page tables in EAT calculations! Two-level paging incurs 3 memory accesses on a TLB miss, not 2.',
        'Always summarize the final fault counts side-by-side at the end of Part (c) so the examiner can verify your trace immediately.',
      ],
    },
    {
      id: 'cs301-q4',
      number: 4,
      unit: 'Unit 3: Virtual Memory & Page Replacement',
      bloomLevel: 'System Diagnostics',
      totalMarks: 15,
      estimatedMinutes: 30,
      questionText:
        'Define thrashing in demand-paged virtual memory systems and explain why simply increasing the degree of multiprogramming eventually causes CPU utilization to collapse. Discuss how the Working Set model and Page-Fault Frequency (PFF) control eliminate thrashing.',
      subParts: [
        '(a) Sketch and explain the relationship between Degree of Multiprogramming and CPU Utilization.',
        '(b) Formulate Denning’s Working Set model W(t, Delta) and explain how the OS detects aggregate memory overcommitment.',
        '(c) Contrast the Working Set model with the Page-Fault Frequency (PFF) strategy in practical operating systems.',
      ],
      markingScheme: [
        {
          id: 'cs301-q4-ms1',
          step: 'Thrashing Definition & Utilization Collapse Mechanism',
          marks: 4,
          expectation:
            'Explains feedback loop: global replacement steals active frames -> fault rate spikes -> processes queue on swap I/O -> scheduler admits even more processes -> CPU utilization plunges.',
        },
        {
          id: 'cs301-q4-ms2',
          step: 'Working Set Model Formulation (W(t, Delta) & D > m)',
          marks: 5,
          expectation:
            'Defines working-set window Delta, total demand D = sum(WSS_i), condition D > m triggering process suspension, and sensitivity to Delta choice.',
        },
        {
          id: 'cs301-q4-ms3',
          step: 'Page-Fault Frequency (PFF) Control Loop',
          marks: 4,
          expectation:
            'Explains upper and lower fault-rate thresholds to dynamically allocate or reclaim physical frames per process.',
        },
        {
          id: 'cs301-q4-ms4',
          step: 'Local vs. Global Replacement Comparison',
          marks: 2,
          expectation:
            'Notes that local or priority page replacement isolates a thrashing process from stealing frames belonging to healthy processes.',
        },
      ],
      answerSections: [
        {
          heading: 'Part (a): Mechanism of Thrashing & Multiprogramming Curve',
          content:
            'Thrashing occurs when a system spends more time paging frames between RAM and backing store than executing user instructions. Initially, raising the degree of multiprogramming improves CPU utilization because when one process blocks on I/O, another runnable process uses the CPU. Past a critical threshold, however, total resident frame demand exceeds available physical frames.',
          formulaOrDiagram:
            'CPU Util (%)\n  100 |            /\\\n      |          /    \\  <-- Thrashing cliff (Demand D > Physical Frames m)\n   50 |        /        \\\n      |      /            \\____\n    0 +-----------------------------> Degree of Multiprogramming',
          keyPoints: [
            'Vicious Feedback Loop: Under global page replacement, a faulting process steals an active frame from another process, triggering cascading faults across all processes.',
            'Scheduler Misdiagnosis: Because processes block waiting for the paging device, CPU utilization drops; a naive long-term scheduler interprets low CPU utilization as idle capacity and admits even more jobs, deepening the collapse.',
          ],
        },
        {
          heading: 'Part (b): Denning’s Working Set Model',
          content:
            'Based on the principle of locality of reference, a process moves through phases where it actively accesses a bounded subset of pages. The Working Set W(t, Delta) is the set of unique pages referenced in the most recent Delta virtual memory references.',
          keyPoints: [
            'Total Demand Equation: Let WSS_i = |W_i(t, Delta)| and D = sum(WSS_i) across all active processes. Let m denote total available physical frames.',
            'Admission & Suspension Rule: If D > m, thrashing will occur. The OS selects a process to suspend and swaps out its frames so remaining processes receive their full working sets.',
            'Sensitivity to Delta: If Delta is too small, it fails to encompass the current locality; if Delta is too large, it merges multiple historical localities and wastes RAM.',
          ],
        },
        {
          heading: 'Part (c): Page-Fault Frequency (PFF) vs. Working Set Model',
          content:
            'Tracking exact working sets on every memory reference is expensive in hardware. Page-Fault Frequency (PFF) offers a more direct, low-overhead control mechanism by monitoring each process’s observed fault rate against two empirically tuned bounds.',
          keyPoints: [
            'Upper Bound Violation: If a process’s fault rate exceeds the upper threshold, the kernel allocates an additional physical frame to it (or suspends another process if no free frames remain).',
            'Lower Bound Violation: If the fault rate drops below the lower threshold, the process holds surplus frames that can be reclaimed into the free pool.',
            'Comparison: Working Set proactively models locality size via reference-bit sampling intervals, while PFF reacts directly to actual fault rates with lower bookkeeping overhead, though PFF can temporarily overshoot during abrupt locality phase transitions.',
          ],
        },
      ],
      examinerTips: [
        'Explicitly state the equation D = sum(WSS_i) > m—it is one of the highest-weighted checkpoints in university OS rubrics.',
        'Mention how switching from global to local page replacement contains the blast radius of a single misbehaving process.',
      ],
    },
    {
      id: 'cs301-q5',
      number: 5,
      unit: 'Unit 4: File Systems & Storage Architecture',
      bloomLevel: 'Design & Calculation',
      totalMarks: 15,
      estimatedMinutes: 30,
      questionText:
        'Analyze UNIX-style multi-level indexed inode file allocation and explain how journaling file systems guarantee metadata consistency after sudden power failure. Calculate the maximum supported file size for a given inode specification.',
      subParts: [
        '(a) Compare contiguous, linked, and indexed allocation strategies across random access speed, external fragmentation, and file growth flexibility.',
        '(b) A UNIX-style inode has 12 direct pointers, 1 single-indirect, 1 double-indirect, and 1 triple-indirect pointer. If each disk block is 4 KB and each block pointer is 4 bytes, calculate the maximum possible file size.',
        '(c) Explain the Write-Ahead Logging (journaling) commit protocol and contrast Metadata Journaling with Data Journaling.',
      ],
      markingScheme: [
        {
          id: 'cs301-q5-ms1',
          step: 'Comparison of Contiguous, Linked & Indexed Allocation',
          marks: 4,
          expectation:
            'Covers sequential/random access O(1) vs O(n), external vs internal fragmentation, and dynamic file expansion trade-offs.',
        },
        {
          id: 'cs301-q5-ms2',
          step: 'Maximum File Size Calculation',
          marks: 5,
          expectation:
            'Correctly calculates P = 4096 / 4 = 1024 pointers per block, computes direct + single + double + triple block counts, and converts to ~4 TB.',
        },
        {
          id: 'cs301-q5-ms3',
          step: 'Journaling Crash-Consistency Protocol',
          marks: 4,
          expectation:
            'Details transaction lifecycle: TxBegin -> Log writes -> TxCommit -> Checkpoint to home locations -> Journal free, plus replay on mount after crash.',
        },
        {
          id: 'cs301-q5-ms4',
          step: 'Metadata vs. Data Journaling Trade-Off',
          marks: 2,
          expectation:
            'Explains double-write bandwidth penalty of full data journaling versus ordered metadata journaling (write data blocks before committing metadata transaction).',
        },
      ],
      answerSections: [
        {
          heading: 'Part (a): File Block Allocation Comparison',
          content:
            'File systems map logical file offsets to physical disk blocks using three classic structures, each trading off access latency against space flexibility.',
          keyPoints: [
            'Contiguous Allocation: Stores blocks sequentially. Fastest sequential and O(1) random access, but suffers severe external fragmentation and makes dynamic file growth costly.',
            'Linked Allocation: Each block stores a pointer to the next block. Zero external fragmentation and effortless growth, but random access is O(n) and pointer corruption breaks the chain (FAT caches pointers in RAM to improve random seeks).',
            'Indexed Allocation (Inodes): Consolidates block pointers into an index structure. Eliminates external fragmentation and supports fast O(1) random access (bounded by small tree depth), with modest metadata pointer overhead.',
          ],
        },
        {
          heading: 'Part (b): Maximum File Size Derivation',
          content:
            'First compute the number of block pointers P that fit inside a single 4 KB indirect block:',
          formulaOrDiagram:
            'Block Size (B)    = 4 KB = 4,096 bytes = 2^12 bytes\nPointer Size      = 4 bytes = 2^2 bytes\nPointers/Block (P)= 4,096 / 4 = 1,024 = 2^10\n\nAddressable Data Blocks:\n  Direct blocks        = 12\n  Single-indirect      = P       = 2^10  = 1,024 blocks         (4 MB)\n  Double-indirect      = P^2     = 2^20  = 1,048,576 blocks     (4 GB)\n  Triple-indirect      = P^3     = 2^30  = 1,073,741,824 blocks (4 TB)\n\nTotal Max File Size:\n  = (12 + 2^10 + 2^20 + 2^30) * 4 KB\n  = 48 KB + 4 MB + 4 GB + 4 TB  ≈  4.004 TB (dominated by triple-indirect)',
        },
        {
          heading: 'Part (c): Journaling Protocol & Metadata vs. Data Modes',
          content:
            'Multi-block operations like file append update three separate structures—inode, data bitmap, and data block. A sudden power loss midway leaves dangling pointers or leaked blocks. Journaling eliminates slow full-disk fsck scans by treating updates as atomic Write-Ahead Log (WAL) transactions.',
          keyPoints: [
            'Step 1 (Journal Write): Write TxBegin record and all modified metadata blocks sequentially to the on-disk journal.',
            'Step 2 (Journal Commit): Flush a TxEnd/Commit record with a checksum once Step 1 reaches persistent storage.',
            'Step 3 (Checkpoint): Write the updated blocks to their final in-place file-system locations and mark the journal transaction free.',
            'Crash Recovery: On reboot, committed transactions are replayed idempotently (redo), while uncommitted transactions are safely ignored.',
            'Metadata (Ordered) vs. Data Journaling: Full data journaling logs both data and metadata twice, halving write throughput. Ordered metadata journaling writes user data blocks directly to their final disk location first, then commits only metadata to the journal—preventing pointers to uninitialized garbage blocks while avoiding double data writes.',
          ],
        },
      ],
      examinerTips: [
        'Express powers of 2 clearly (2^10 = 1 KB, 2^20 = 1 MB, 2^30 = 1 GB, 2^40 = 1 TB) so the examiner can follow your arithmetic even without a calculator.',
        'Always mention the ordering constraint in ordered metadata journaling (data written to home block BEFORE metadata transaction commits) to earn full credit.',
      ],
    },
  ],
};

export const SAMPLE_SOURCE_PRESETS: SampleSourcePreset[] = [
  {
    id: 'preset-os',
    label: 'Operating Systems Syllabus',
    courseTitle: 'CS301: Operating Systems',
    summary: '4 units covering CPU scheduling, deadlocks, virtual memory, and file systems.',
    sourceText: `CS301: OPERATING SYSTEMS — END SEMESTER SYLLABUS

Unit 1: Process Management & CPU Scheduling
- Process states, PCB, context switching, threads vs processes (user-level vs kernel-level).
- CPU Scheduling algorithms: FCFS, SJF, SRTF, Round Robin, Priority Scheduling, Multi-Level Feedback Queue (MLFQ).
- Performance metrics: throughput, turnaround time, waiting time, response time, starvation & aging.

Unit 2: Concurrency, Synchronization & Deadlocks
- Critical section problem, Peterson’s solution, hardware atomics (test-and-set, compare-and-swap).
- Semaphores, mutex locks, monitors, classical problems (Producer-Consumer, Readers-Writers, Dining Philosophers).
- Deadlocks: Four Coffman conditions, Resource Allocation Graphs, Deadlock Prevention, Deadlock Avoidance (Banker’s Algorithm), Detection and Recovery.

Unit 3: Virtual Memory & Page Replacement
- Contiguous allocation, internal vs external fragmentation, paging, multi-level page tables, inverted page tables, TLB and Effective Access Time.
- Demand paging, copy-on-write, page replacement algorithms (FIFO, Optimal, LRU, Clock/Second-Chance), Belady’s Anomaly.
- Frame allocation strategies, Thrashing, Working Set model, Page-Fault Frequency (PFF).

Unit 4: Storage & File Systems
- File allocation methods: contiguous, linked, indexed (UNIX multi-level inodes).
- Free-space management, directory implementation, VFS architecture.
- Crash consistency: fsck vs Write-Ahead Logging (Metadata & Data Journaling), Disk scheduling (SCAN, C-SCAN, LOOK).`,
  },
  {
    id: 'preset-bio',
    label: 'Cell Biology Lecture Notes',
    courseTitle: 'BIO204: Molecular & Cellular Biology',
    summary: 'Lecture notes on cellular respiration, membrane transport, signal transduction, and cell cycle checkpoints.',
    sourceText: `BIO204: MOLECULAR & CELLULAR BIOLOGY — LECTURE NOTES

Topic 1: Membrane Transport & Bioenergetics
- Fluid mosaic model, phospholipid bilayer asymmetry, cholesterol buffering of membrane fluidity.
- Passive diffusion vs facilitated diffusion (channels, carriers) vs primary/secondary active transport (Na+/K+ ATPase pump maintaining resting membrane potential).
- Oxidative phosphorylation in mitochondria: Electron Transport Chain (Complexes I–IV), proton motive force across inner mitochondrial membrane, chemiosmotic coupling via F0F1 ATP Synthase, uncoupling proteins (thermogenin).

Topic 2: Intracellular Signal Transduction
- G-Protein Coupled Receptors (GPCRs): heterotrimeric G-alpha/beta/gamma activation, adenylyl cyclase, cAMP second messenger, Protein Kinase A (PKA) amplification cascade, signal termination via GTPase activity and phosphodiesterases.
- Receptor Tyrosine Kinases (RTKs): ligand-induced dimerization, autophosphorylation, Ras-Raf-MEK-ERK MAPK signaling pathway and oncogenic Ras mutations.

Topic 3: Eukaryotic Cell Cycle & Checkpoint Regulation
- G1, S, G2, and M phases; Cyclin-Dependent Kinases (CDKs) and cyclin oscillations.
- G1/S restriction point: Retinoblastoma (Rb) phosphorylation releasing E2F transcription factors.
- DNA damage response: ATM/ATR kinases, p53 stabilization, p21 CDK inhibitor arrest vs apoptosis induction via Bax/Bcl-2.`,
  },
  {
    id: 'preset-econ',
    label: 'Macroeconomics Unit Notes',
    courseTitle: 'ECON210: Intermediate Macroeconomics',
    summary: 'Notes covering IS-LM equilibrium, Philips curve expectations, monetary policy transmission, and Solow growth.',
    sourceText: `ECON210: INTERMEDIATE MACROECONOMICS — REVISION NOTES

Module 1: Goods & Financial Markets (IS-LM Framework)
- Goods market equilibrium: Aggregate demand Z = C(Y - T) + I(Y, r) + G; autonomous spending multiplier and paradox of thrift.
- Money market equilibrium (LM relation) and central bank interest rate targeting.
- Fiscal vs Monetary policy shifts in IS-LM: crowding-out effect on private investment, liquidity trap (Zero Lower Bound) where monetary expansion loses traction and fiscal policy becomes dominant.

Module 2: Inflation, Unemployment & the Expectations-Augmented Phillips Curve
- Original Phillips Curve trade-off vs stagflation breakdown in the 1970s.
- Natural Rate of Unemployment (NAIRU) and adaptive vs anchored inflation expectations: pi_t = pi_t^e - alpha(u_t - u_n).
- Sacrifice ratio and credibility effects in central bank disinflation.

Module 3: Long-Run Growth (Solow-Swan Model)
- Aggregate production function with constant returns to scale and diminishing marginal product of capital: y = f(k).
- Capital accumulation equation: delta_k = s*f(k) - (delta + n + g)*k; steady-state equilibrium and Golden Rule savings rate.
- Role of exogenous technological progress in sustaining per-capita income growth.`,
  },
];
