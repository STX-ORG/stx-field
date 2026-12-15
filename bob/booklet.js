// Bob's Railroad Track Construction & Maintenance Procedures booklet (Bob Adams, December 2026).
// Each section is a fold-open group on the Building With Bob screen; each procedure is its own page.
// Plain text only. "related" lists calculator ids shown as buttons at the bottom of the page.
"use strict";
const FIGS = {
  section: '<svg viewBox="0 0 360 200" role="img" aria-label="Ballasted track cross-section, side view" font-family="-apple-system,Segoe UI,Roboto,sans-serif">' +
    '<path d="M60 160 L330 160 L345 196 L45 196 Z" fill="#d8cfbf" stroke="#8a7f6c"/>' +
    '<path d="M70 146 Q195 138 320 146 L330 160 L60 160 Z" fill="#b9ad97" stroke="#8a7f6c"/>' +
    '<path d="M78 146 Q100 98 130 92 L290 92 Q312 98 318 146 Z" fill="#9a9a96" stroke="#6b6b66"/>' +
    '<g fill="#6b6b66" opacity=".55"><circle cx="110" cy="130" r="3"/><circle cx="150" cy="122" r="3"/><circle cx="200" cy="132" r="3"/><circle cx="250" cy="120" r="3"/><circle cx="290" cy="132" r="3"/><circle cx="175" cy="110" r="2.5"/><circle cx="230" cy="138" r="2.5"/><circle cx="130" cy="140" r="2.5"/></g>' +
    '<g fill="#7a5a3c" stroke="#4e3824">' + [118, 158, 198, 238, 278].map((x) => '<rect x="' + x + '" y="80" width="26" height="16" rx="1"/>').join("") + "</g>" +
    '<g fill="#4c5560">' + [118, 158, 198, 238, 278].map((x) => '<rect x="' + (x - 2) + '" y="76" width="30" height="4"/>').join("") + "</g>" +
    '<rect x="100" y="64" width="216" height="12" rx="2" fill="#7d8792" stroke="#4c5560"/>' +
    '<g font-size="11" font-weight="700" fill="#142033"><text x="6" y="70">RAIL</text><text x="6" y="92">TIES</text><text x="6" y="122">BALLAST</text><text x="6" y="152">SUB-BALLAST</text><text x="6" y="182">SUBGRADE</text></g>' +
    '<g stroke="#142033" stroke-width="1"><path d="M34 67 L100 70"/><path d="M34 89 L118 88"/><path d="M58 119 L100 120"/><path d="M84 149 L96 150"/><path d="M68 179 L90 180"/></g></svg>',
  directFix: '<svg viewBox="0 0 360 200" role="img" aria-label="Direct fixation track: rail on resilient baseplates on a concrete slab" font-family="-apple-system,Segoe UI,Roboto,sans-serif">' +
    '<path d="M40 136 L320 136 L340 154 L60 154 Z" fill="#cfcfca" stroke="#8d8d88"/><path d="M60 154 L340 154 L340 180 L60 180 Z" fill="#b3b3ad" stroke="#8d8d88"/><path d="M40 136 L60 154 L60 180 L40 162 Z" fill="#9f9f99" stroke="#8d8d88"/>' +
    [110, 240].map((x) => '<rect x="' + (x - 34) + '" y="122" width="68" height="14" rx="3" fill="#6d5a8c" stroke="#3f3352"/><rect x="' + (x - 40) + '" y="117" width="80" height="6" fill="#5b6470"/>' +
      '<circle cx="' + (x - 32) + '" cy="114" r="5" fill="#8a929c" stroke="#4c5560"/><circle cx="' + (x + 32) + '" cy="114" r="5" fill="#8a929c" stroke="#4c5560"/>').join("") +
    '<rect x="56" y="70" width="260" height="14" rx="2" fill="#9aa3ad" stroke="#4c5560"/><rect x="56" y="84" width="260" height="22" fill="#7d8792" stroke="#4c5560"/><rect x="56" y="106" width="260" height="11" fill="#8b949e" stroke="#4c5560"/>' +
    '<g font-size="11" font-weight="700" fill="#142033"><text x="8" y="40">STEEL RAIL</text><text x="196" y="30">RESILIENT BASEPLATE</text><text x="196" y="43">/ FASTENER</text><text x="120" y="197">CONCRETE SLAB (NO BALLAST OR TIES)</text></g>' +
    '<g stroke="#142033" stroke-width="1" fill="none"><path d="M40 44 L80 72"/><path d="M250 47 L240 122"/><path d="M200 186 L196 172"/></g></svg>',
};
const BOOKLET = {
  title: "Bob's Track Procedures",
  by: "Bob Adams, December 2026. Based on AREMA practices, FRA standards and Bob's own methods.",
  disclaimer: [
    "This booklet is a general educational guide only. It summarizes common practices based on the AREMA Manual for Railway Engineering, FRA Track Safety Standards (49 CFR Part 213), and typical Class I, transit and industrial railroad methods.",
    "All work must follow site-specific engineered plans, the owning railroad's standards and specifications, and applicable federal and state regulations, and must be done by qualified people under proper supervision. Railroad construction is dangerous. Always put safety, proper training and the track owner's requirements first.",
  ],
  references: [
    "AREMA Manual for Railway Engineering (current edition) and Portfolio of Trackwork Plans",
    "49 CFR Part 213: Track Safety Standards",
    "Owning railroad standards (Class I, transit agency or industrial)",
    "Project-specific geotechnical report and engineered plans",
  ],
  sections: [
    { n: 1, title: "Planning, Engineering & Survey Control", procs: [
      { id: "p11", title: "Pre-construction planning", steps: [
        "Review project goals, traffic requirements and connection points to existing track. Always identify existing structures such as buildings, gates, barriers and loading docks.",
        "Perform a topographic survey and geotechnical investigation (borings, soil strength, compressibility, frost potential).",
        "Develop the horizontal alignment (tangents, and curves with spirals as needed) and the vertical profile with design elevations.",
        "Establish survey control points and benchmarks. Protect them, and make sure everyone knows where they are so they don't get disturbed.",
        "Coordinate with utilities, connecting railroads (CSX, NS, GWRR, etc.) and the track owner for permits and standards.",
      ] },
      { id: "p12", title: "Setting up the transit / total station for top of rail", related: ["stations", "superel"], steps: [
        "Set the instrument on a stable control point with a clear line of sight, and level it carefully.",
        "Shoot existing top of rail (TOR) elevations on the existing rail (low rail on curves) at regular stations: typically every 100 ft on tangents and every 50 ft on curves.",
        "Record key points: point of switch (PS), point of curve (PC), point of tangent (PT), point of frog (PF) and structure locations.",
        "On curves, measure and record superelevation if required (the difference between the high and low rail).",
        "Calculate the required subgrade elevation: design TOR minus (ballast depth under tie + tie thickness + rail height + plate allowance). That's how far you raise the receiver on the grade rod.",
        "If needed, set grade stakes for construction.",
      ] },
      { id: "p13", title: "Metric to U.S. standard (customary) conversion", related: ["ftin", "convert"],
        intro: "Use exact conversions. Confirm the project's specified foot definition.",
        notes: ["1.28 ft = 1' 3 3/8\"", "1 inch = 0.083 ft (1 ÷ 12 = 0.0833…)", "Standard gage: 4.71 ft = 4' 8 1/2\""],
        stepsTitle: "Example: turning a TOR reading of 2.31 ft into feet and inches",
        steps: [
          "Feet first: 2.31 ft is 2 ft with .31 left over.",
          "Inches: .31 × 12 = 3.72, so 3 inches with .72 left over.",
          "Sixteenths: .72 × 16 = 11.52, so 11.5/16.",
          "Answer: 2' 3 11.5/16\", which rounds to 2' 3 3/4\".",
        ],
        after: "Always verify with the project surveyor or supervisor, and keep elevations to the required precision." },
    ] },
    { n: 2, title: "Site Preparation, Grading & Soft Areas", procs: [
      { id: "p21", title: "Clearing, cutting grade & subgrade preparation", steps: [
        "Always check with the site authority and call 811 before any ground disturbance, to prevent damage to utilities and other surprises.",
        "Set up the transit and check stakes or TOR before grading begins.",
        "Clear and grub: remove vegetation, trees, stumps and topsoil. Check continuously so you don't over-excavate.",
        "Cut or fill to the design subgrade elevation and cross-slope (typically crowned or sloped for drainage). Use the site plans and staking, or confirm with supervision.",
        "Compact the subgrade thoroughly, and document compaction if required (commonly 95% modified Proctor, or per the geotechnical report).",
        "Proof-roll the subgrade to find soft spots.",
        "Install drainage features (side ditches, pipes, underdrains) as designed.",
      ] },
      { id: "p22", title: "Handling soft or weak areas", intro: "Always follow the geotechnical engineer's recommendations. Common methods:", notes: [
        "Undercut and replace with suitable material.",
        "Geosynthetics: separator geotextile plus geogrid reinforcement.",
        "Chemical stabilization (lime, cement or fly ash).",
        "Mechanical: stone columns, deep soil mixing, PVDs (wick drains) with surcharge.",
        "Stage construction with monitoring for large embankments on soft clay or peat.",
        "Lightweight fills, shale, clay or slate where settlement must be kept to a minimum.",
      ] },
      { id: "p23", title: "Building into or against existing structures", notes: [
        "Match design elevations and build smooth transition zones. Don't foul.",
        "Compact carefully against structures, and don't undermine foundations.",
        "Keep drainage continuous around structures.",
        "Use temporary shoring if you're excavating near existing structures.",
        "Coordinate with structure owners and utility companies.",
      ] },
    ] },
    { n: 3, title: "Sub-ballast, Ballast Pad & Track Ballast", procs: [
      { id: "p31", num: "3.1", title: "Surfacing and ballast depth", related: ["ballast", "stations", "stone"], fig: "section", steps: [
        "Place the specified sub-ballast and compact it to the required density.",
        "Place a bottom ballast pad of angular crushed stone.",
        "Level it, check it with the transit, and compact the bottom ballast before placing ties.",
        "After the track is built, distribute ballast, raise the track with the transit to the height you need, tamp the ties, and dress the track centers and shoulders.",
      ], notes: ["Typical minimum depth under the bottom of tie: 6 inches (or per design). Keep proper shoulder width and slope.", "Typical ballasted track, bottom to top: subgrade, sub-ballast, ballast, ties, rail."] },
    ] },
    { n: 4, title: "Ties: Installation & Replacement", procs: [
      { id: "p41", title: "New tie installation", related: ["ties"], steps: [
        "Confirm spacing per the plans (typically 20\").",
        "Place ties square to the centerline, with the ends lined up evenly.",
        "Wood ties: heart side down. Make sure the plates have full bearing.",
        "Place tie plates centered on the ties, and straight.",
      ] },
      { id: "p42", title: "Tie replacement", related: ["ties"], steps: [
        "Remove the fasteners (spikes, clips, anchors or bolts) and put them in the designated area.",
        "Pull or cut out the old tie. Clean the crib.",
        "Insert the new tie (heart side down for wood).",
        "Install plates and fasteners. Restore gage if needed.",
        "Tamp ballast thoroughly under both rails.",
        "Clean up all old ties and pieces and put them in the designated area.",
      ] },
    ] },
    { n: 5, title: "Rail: Installation & Replacement", procs: [
      { id: "p51", title: "New track installation", related: ["ties", "rail", "railtemp"], steps: [
        "Lay out a string line off the stakes or existing track and mark tie spacing (confirm with your supervisor).",
        "Distribute tie plates (2 per mark) and spike kegs: 1 keg per 25 marks on tangent, 1 keg per 12 marks on curves over 2 degrees. Distribute joint bars (2) and bolts (6) every 12 marks to keep the rail joint stagger (minimum 12 ft, unless it's a special condition).",
        "Distribute ties heart side down, marking the line side fiddle, placing tie plates, and setting 1 spike evenly in every tie plate.",
        "Distribute rail sections. Relay rail: spin it so the worn side goes to the field side. New rail: letters facing the field side.",
        "Install no more than 400 ft of stick rail at a time, gaged and anchored, keeping the stagger.",
        "Set proper gaps at the joints from the gap chart.",
        "Finish the line side of the track, including joints, before starting the gage side rail. The fiddle is 18 1/2\". On curves it always goes to the high side; match the straightaways.",
        "Set gage to 4' 8 1/2\", measured 5/8\" below the top of the rail head (FRA 49 CFR 213.53).",
        "Spike, clip or fasten the rail. Install anchors.",
        "Weld joints where needed. Install near the neutral temperature.",
        "Bolt temporary joints if required, then fully fasten.",
      ] },
      { id: "p52", title: "Rail replacement", related: ["railtemp", "rail"], steps: [
        "Use rail trains or specialized equipment for longer sections. Standard equipment is fine for standard stick rail (30 to 39 ft). Use a spreader bar or 2 machines for 80 ft sticks.",
        "Check the rail temperature and measure the exact length. Remove bolts from the joints or cut the rail, pull spikes, remove anchors and put them in the designated area. Remove the old rail with approved saws and impacts. Never torch out holes.",
        "Knock down high crib centers, clean off the plates, make sure the plates sit flush on the tie, and plug holes with the designated material.",
        "Place the new rail and make sure it exactly matches the section you removed, so you don't get track buckles or joint breaks. Set gage, fasten, and weld or bolt as specified.",
        "Dress the ballast and surface the track.",
      ] },
    ] },
    { n: 6, title: "Turnouts & Crossings", procs: [
      { id: "p61", title: "Step-by-step turnout construction", steps: [
        "Get the job-specific drawing for the turnout.",
        "Lay out precisely from the point of switch using survey stakes or existing track, and run a string line marking tie spacing according to the drawing.",
        "Place and align the switch ties according to the drawing.",
        "Distribute the point section plates, braces, spikes, clips and all other plates needed to build the turnout, including the frog plates.",
        "Mark the fiddle on the straight side of the turnout and set 1 spike per plate for the whole length of the turnout.",
        "Mark the point of switch (POS) on the straight stock rail and set it on the edge of the 1st stand tie. Connect all adjoining rails to complete the line side (measure, drill holes and install a point protector if required). Mark tie spacing on top of the straight side rail, finalize tie spacing, spike to completion, and align the turnout straight.",
        "Mark the POS on the bent stock rail and set it in the same position as the straight stock rail. Fasten down both sides to the gage plate.",
        "Measure and drill heel blocks for both stock rails. Remove the trans clips and install the points and closure rails. After installing, double-check that the points are square, then gage and spike the heel blocks.",
        "Measure and set the frog at the spot shown on the drawing, and pre-gage. Remove the bolts, washers, nuts and bars, and set them in the frog grooves.",
        "Measure and install the remaining closure rails to the front of the frog and bolt them together.",
        "Install the tail rail off the back end of the frog.",
        "Gage and spike down the entire line side and point section. Double-check that the turnout is aligned straight before you go on. Gage and spike the frog, leaving the hook plates attached to the curve closure rails.",
        "Mark all curve closure stations for the line rail, set the rail to the stated measurement, and set spikes. Step back to the front of the turnout and eyeball it to make sure the curve is smooth. If you're satisfied, spike down the curve closure from the heel block to the frog.",
        "Mark out the tail rail closure points and set them. Eyeball it again, then spike down the curve tail rail.",
        "Gage and spike the gage side of the curve closure to the end of the turnout, including the rest of the frog plates.",
        "Install guard rails if required.",
        "Install the trans clips and the #1 and #2 throw rods to the point section. Thrown to one side, the gap between the point and the stock rail should read between 4 3/4\" and 5\".",
        "Set the stand on the end of the stand ties and install the connecting rod to the stand and the #1 throw rod. Center the points with a tape measure, set spikes in the middle hole of the stand, then test the throw. If the throw is close, drive the spikes down on the stand and do the final adjustment with shims. Place the keepers and drive the spikes to finish.",
      ] },
      { id: "p62", title: "Crossing installation", related: ["stations", "stone"], steps: [
        "Locate the crossing on the blueprint or with the site owner. Make sure there are no obstructions, utilities or other obstacles. Measure the crossing length, mark the center of the crossing, and set up elevation points if survey stakes aren't available.",
        "Set up reference points or stakes so the TOR and crossing center don't drift.",
        "Demo the track or existing crossing. Stockpile or haul off the overburden, old ties and OTM if needed.",
        "Excavate to 12 to 14 inches below the bottom of tie (use shoring if needed). Dig carefully so you don't disturb the hard pan. If you hit hard pan before you reach depth, dig a small area to check the soil. If conditions aren't good, talk to the site owner and supervision.",
        "Once you reach depth, install the geotextile or geogrid (asphalt or concrete if the owner requires it). Then put down 6\" of GAB (or other approved sub-ballast material) in 2 to 3 inch lifts, rolled and vibrated to proper compaction. Have it tested by a geotechnical engineer if required, or proof-roll it with a fully loaded dump truck.",
        "If asphalt is required, install the geotextile or geogrid on top of the cured asphalt, then the 6\" of GAB (or other approved sub-ballast material).",
        "Place a 4 inch ballast pad on top of the subgrade. Roll and compact it.",
        "Weld the rail together if the length of the crossing requires it.",
        "Run a string line, mark the center of the crossing, and space ties at 19 1/2\" starting at the center and working out both ways (unless the owner or plans say otherwise). With 10 ft ties the fiddle is 21 1/2\" instead of 18 1/2\" on an 8' 6\" tie.",
        "Set the rails and build the crossing panel. On a curve, mark spacing on both rails for proper tie spacing if crossing panels or planks are used. Tie in both ends with staggers of no less than 3 ft.",
        "Jack the panel to the height you need, fill the cribs with ballast across the crossing, and tamp. Check all alignment and elevations before moving on.",
        "Regulate the track or hand dress, and remove all debris before installing the timber, concrete panel or cattle guard crossing surface. Install rubber flange if required. Concrete panels or timber: drill holes, set and lag down. Cattle guard: set plates in the center, place the rails and spike down.",
        "Apply asphalt or concrete if needed.",
      ] },
    ] },
    { n: 7, title: "Direct Fixation Track", procs: [
      { id: "p71", title: "Direct fixation track", fig: "directFix", intro: "Used in tunnels, on bridges, on transit systems, or anywhere ballast is impractical. Resilient fasteners on a concrete slab, with no ballast or ties.", steps: [
        "Build forms, and cast or prepare the concrete slab or plinths to precise design elevations.",
        "Clean and prepare the concrete surface. Install anchor inserts if they weren't cast in.",
        "Set the resilient elastomeric fasteners / baseplates and temporarily secure them.",
        "Place and align the rail with the laser level and transit, and complete it to tight tolerances (gage, line and surface). Weld clips to the baseplates if required.",
        "Pour non-shrink grout or lock the anchors, and allow the manufacturer's cure time before use. Torque fasteners to the manufacturer's specifications.",
        "Perform the final survey and inspection.",
      ] },
    ] },
    { n: 8, title: "Surfacing, Lining & Finishing", procs: [
      { id: "p81", title: "Surfacing, lining & finishing", related: ["stations", "ballast", "curve", "superel"], steps: [
        "Set up the transit and shoot the survey stakes or existing track for a guide point. Raise the track to final TOR elevation (allow for expected settlement).",
        "Align the track to the design alignment using a plumb bob and tape measure, referencing the survey stakes or existing track.",
        "Tamp ballast firmly under both rails (mechanical tampers preferred). Don't tamp the center of wood ties; it can break them in the middle.",
        "Dress the ballast shoulders and slopes to the standard cross-section: shoulders are generally 6\" wide, then a 2:1 slope (or as shown on the drawings).",
        "Be careful regulating near bridges, crossings, fixed structures and through turnouts. Brooms wear fast there, and the wings can get damaged.",
        "Final check of gage, cross-level, alignment and surface. Make sure the track is uniform and stable.",
      ] },
    ] },
    { n: 9, title: "Quality Control & Inspection", procs: [
      { id: "p91", title: "Quality control & inspection", steps: [
        "Verify subgrade elevation, compaction and drainage.",
        "Confirm ballast depth, quality and section.",
        "Check rail and tie stagger, spacing, condition and fastening.",
        "Measure gage 5/8\" below TOR (no more than 1/4\" of variance should be acceptable), TOR elevations and alignment within 1\", and geometry against FRA class limits.",
        "Document all work with pictures and, when needed, get the railroad's acceptance before placing the track in service.",
      ] },
    ] },
  ],
};
// Every procedure page in one list, with its section, for routing and search.
const PROCS = [];
BOOKLET.sections.forEach((s) => s.procs.forEach((p, i) => PROCS.push(Object.assign({ sec: s, num: s.procs.length > 1 ? s.n + "." + (i + 1) : String(s.n) }, p))));
PROCS.push({ id: "pabout", sec: { n: "", title: "About Bob's booklet" }, num: "", title: "Disclaimer & references", about: true });
