export const mockAnalyses = {
  "transcript-001": {
    "score": {
      "value": 6,
      "label": "Reliable and Productive",
      "band": "Productivity",
      "justification": "Karthik is a highly reliable performer (Layer 1) who has gained the trust of the founder. He maintains a production tracking sheet and coordinates Tier 1 quality complaints, taking load off the founder. However, his work does not pass the Survivability Test: the tracking sheet is maintained personally by him, and if he left, the tracking would stop. There is one genuine Layer 2 systems building signal (the deburring station layout study that saved 10 mins per batch). The founder also explicitly notes that Karthik lacks independent initiative and does not push back (Sir, I think we should do it differently), which creates a ceiling on scoring him above 6. He is a strong executor, not a proactive problem identifier.",
      "confidence": "high"
    },
    "evidence": [
      {
        "quote": "He helps me with production tracking. Earlier I used to maintain everything in my head... Now Karthik maintains a sheet. Every evening he updates it and sends it to me on WhatsApp.",
        "signal": "positive",
        "dimension": "execution",
        "interpretation": "Karthik is highly reliable at task execution, but this tracker is personally operated by him. It is a personal task absorption, not a self-sustaining system."
      },
      {
        "quote": "Karthik takes the first call. He notes down the complaint, talks to the QC team, and gives me a summary.",
        "signal": "positive",
        "dimension": "execution",
        "interpretation": "Karthik successfully absorbs operational coordination, relieving the founder's daily firefighting load."
      },
      {
        "quote": "He helped set up the machine layout. He did a study on cycle times and suggested we move the deburring station closer to the CNC machines... Saved maybe 10 minutes per batch.",
        "signal": "positive",
        "dimension": "systems_building",
        "interpretation": "This is a genuine systems building contribution (Layer 2) that has a direct physical improvement on cycle time (TAT)."
      },
      {
        "quote": "he doesn't really push back. If I tell him to do something, he does it. Even if it's not the best way.",
        "signal": "negative",
        "dimension": "execution",
        "interpretation": "The supervisor explicitly identifies a lack of independent initiative and corrective feedback, confirming Karthik is operating in the Productivity band (executing orders) rather than the Performance band (independent problem identification)."
      }
    ],
    "kpiMapping": [
      {
        "kpi": "Quality",
        "evidence": "Coordinates Tier 1 customer quality complaints and summaries for the founder",
        "systemOrPersonal": "personal"
      },
      {
        "kpi": "TAT",
        "evidence": "Deburring station layout study optimized material handling, saving 10 minutes per batch",
        "systemOrPersonal": "system"
      }
    ],
    "gaps": [
      {
        "dimension": "systems_building",
        "detail": "No mention of self-sustaining systems or trackers that will run without Karthik's personal daily input (Survivability Test)."
      },
      {
        "dimension": "change_management",
        "detail": "While the supervisor mentions that floor workers know him and speak Marathi, there is no detailed evidence of how Karthik handles worker resistance when implementing changes."
      }
    ],
    "followUpQuestions": [
      {
        "question": "If Karthik took a week off, would the production tracking sheet still get updated daily, or would it stop?",
        "targetGap": "systems_building",
        "lookingFor": "Signs of process institutionalization vs. personal dependency."
      },
      {
        "question": "Have you seen Karthik train any factory workers to maintain the drum brake line layout or track rejections on their own?",
        "targetGap": "change_management",
        "lookingFor": "Evidence of coaching and system transfer to local operators."
      },
      {
        "question": "How did Karthik convince the floor workers to move the deburring station? Was there any push-back from them?",
        "targetGap": "change_management",
        "lookingFor": "How the Fellow manages floor relations and navigates change resistance."
      }
    ],
    "detectedBiases": [
      {
        "bias": "Presence Bias",
        "evidence": "He's always on the floor. He's not one of those people who sits in the office and sends emails.",
        "description": "The supervisor values physical floor presence highly and might conflate 'being present' with actual strategic systems building."
      }
    ]
  },
  "transcript-002": {
    "score": {
      "value": 7,
      "label": "Problem Identifier",
      "band": "Performance",
      "justification": "Although the supervisor's tone is critical, Meena has demonstrated genuine Layer 2 systems building. She built an order tracker, quantified line rejections (uncovering that Line 3 has a 14% rate vs. 6% average, which nobody had measured before), and created an SOP for the cutting section. Crucially, her dispatch risk alert directly saved a real Decathlon shipment. The supervisor exhibits Presence Bias—rating her lower because she spends time on her laptop building Excel sheets instead of 'being on the floor.' Meena qualifies as a Level 7 because she proactive identified problems (Line 3, dispatch risks) that the supervisor had not asked her to track. However, she has a major change management gap: her SOP is pinned to the wall but ignored by the cutting master.",
      "confidence": "high"
    },
    "evidence": [
      {
        "quote": "She spends too much time on her laptop... after 30 minutes she's back at her desk typing.",
        "signal": "neutral",
        "dimension": "execution",
        "interpretation": "Supervisor exhibits Presence Bias, viewing laptop work as disengagement, ignoring that this is where Meena builds trackers and processes."
      },
      {
        "quote": "She found that Line 3 has 14% rejection compared to 6% average on the other lines. Nobody had quantified this before.",
        "signal": "positive",
        "dimension": "systems_building",
        "interpretation": "Strong evidence of Level 7 behavior (Problem Identifier). She went beyond existing assumptions to quantify and expose a specific structural problem."
      },
      {
        "quote": "She wrote something she calls an 'SOP' for the cutting section... It's well-written. But nobody uses it.",
        "signal": "negative",
        "dimension": "change_management",
        "interpretation": "Identifies a critical change management and process adoption failure. Building a spec is only half the job; getting worker buy-in was neglected."
      },
      {
        "quote": "She started tracking which orders are at risk of missing the ship date and sending me a daily email by 11 AM... Two weeks ago we saved a shipment to Decathlon because of this.",
        "signal": "positive",
        "dimension": "systems_building",
        "interpretation": "A highly successful systems building contribution (Layer 2) that has a direct, measurable KPI impact by preventing shipment delays."
      }
    ],
    "kpiMapping": [
      {
        "kpi": "Quality",
        "evidence": "Quantified Line 3 rejection rate at 14% vs. 6% average to spot quality issues.",
        "systemOrPersonal": "system"
      },
      {
        "kpi": "TAT",
        "evidence": "11 AM dispatch risk tracker allowed COO to push at-risk orders and saved a Decathlon shipment.",
        "systemOrPersonal": "system"
      }
    ],
    "gaps": [
      {
        "dimension": "change_management",
        "detail": "There is a major gap in process adoption. The cutting master ignores Meena's SOP because of phone call distractions, and Meena did not adapt the system to floor realities."
      }
    ],
    "followUpQuestions": [
      {
        "question": "When the production manager dismissed Meena's 14% rejection data by saying 'we know Line 3 has issues,' how did Meena respond? Did she offer to help solve the operator training issue?",
        "targetGap": "change_management",
        "lookingFor": "Whether Meena can move from problem identification (Level 7) to collaborative problem solving (Level 8)."
      },
      {
        "question": "What is Meena doing to help the cutting master adopt the SOP, other than pinning it to the wall? Is she shadowing him to see when he gets distracted?",
        "targetGap": "change_management",
        "lookingFor": "Active change management and Socratic problem-solving on the factory floor."
      }
    ],
    "detectedBiases": [
      {
        "bias": "Presence Bias",
        "evidence": "If you're not on the floor, you're not seeing what's happening... after 30 minutes she's back at her desk typing.",
        "description": "The COO values visible manual floor presence over desk-based analysis, showing bias against digital systems building work."
      }
    ]
  },
  "transcript-003": {
    "score": {
      "value": 5,
      "label": "Consistent Performer",
      "band": "Productivity",
      "justification": "This transcript is a classic case of Helpfulness Bias. The founder is glowing and calls Anil her 'right hand,' but the evidence reveals task absorption rather than systems building. Anil is personally filtering problems, handling retailer complaints, running meetings, and doing the production planning for Raghav (the production manager). If Anil leaves tomorrow, everything he is doing collapses, meaning his work fails the Survivability Test. The meeting structure is the only genuine Layer 2 system he built. The 3 AM emergency response is heroic but represents personal dependency, not a system. Anil is an excellent individual contributor absorbing founder workload, placing him at a Level 5-6 rather than the 9-10 suggested by the supervisor's tone.",
      "confidence": "high"
    },
    "evidence": [
      {
        "quote": "Every morning he's in my office at 8:15... He tells me — these 3 need your decision, these 7 I'll handle.",
        "signal": "positive",
        "dimension": "execution",
        "interpretation": "High execution capability. Anil is absorbing the daily administrative load, acting as an executive assistant to the founder."
      },
      {
        "quote": "If a retailer calls about expired stock... Anil takes the call, logs it, coordinates... Our complaint closure time has gone from 5 days to under 2 days since he started.",
        "signal": "positive",
        "dimension": "kpi_impact",
        "interpretation": "Shows positive KPI impact (NPS/TAT), but it is driven by Anil's personal responsiveness (task execution), not an automated or self-running workflow."
      },
      {
        "quote": "He manages the daily production meeting. I used to run it... Anil took it over, made a structure, now it's 20 minutes.",
        "signal": "positive",
        "dimension": "systems_building",
        "interpretation": "This is a genuine systems building contribution (Layer 2) where he successfully institutionalized a meeting template to save time."
      },
      {
        "quote": "Anil has started doing Raghav's planning for him. Raghav gives Anil the list of orders and Anil creates the production schedule. I know this is not ideal — Raghav should do his own planning.",
        "signal": "negative",
        "dimension": "change_management",
        "interpretation": "Raghav is delegating his own work to the Fellow. This creates dependency rather than building Raghav's capability, which will cause the planning process to crash once Anil leaves."
      }
    ],
    "kpiMapping": [
      {
        "kpi": "TAT",
        "evidence": "Complaint closure time dropped from 5 days to under 2 days, and daily production meetings were reduced from 45 to 20 minutes.",
        "systemOrPersonal": "personal"
      },
      {
        "kpi": "Quality",
        "evidence": "Prevented compromised dairy batch from reaching Reliance Fresh during a 2 AM power outage.",
        "systemOrPersonal": "personal"
      }
    ],
    "gaps": [
      {
        "dimension": "systems_building",
        "detail": "Anil is running the planning schedules and complaints manually. He has not built any tracker or automated interface that Raghav or the distributors can use without him."
      },
      {
        "dimension": "change_management",
        "detail": "Instead of coaching Raghav to plan better, Anil is doing it for him, indicating a failure to transfer process ownership."
      }
    ],
    "followUpQuestions": [
      {
        "question": "If Anil left tomorrow, who would create the production schedule? How will Raghav learn to do it himself?",
        "targetGap": "change_management",
        "lookingFor": "Plans to transfer skills from the Fellow to the internal team."
      },
      {
        "question": "Instead of Anil taking all distributor calls, has he built a template or shared sheet where distributors can view stock levels on their own?",
        "targetGap": "systems_building",
        "lookingFor": "Attempts to build decentralized self-service systems rather than manual gatekeeping."
      }
    ],
    "detectedBiases": [
      {
        "bias": "Helpfulness Bias",
        "evidence": "Anil is my right hand. I don't know how we managed before him... He takes so much off my plate.",
        "description": "The founder rates the Fellow exceptionally high because her own personal workload and firefighting have decreased, masking the lack of scalable systems building."
      }
    ]
  }
};
