export type InstitutionGroup =
  | "state"
  | "public"
  | "inst"
  | "pg"
  | "priv"
  | "prof";

export interface SriLankaInstitution {
  name: string;
  shortName: string;
  group: InstitutionGroup;
  district: string;
}

export const SL_GROUP_LABELS: Record<InstitutionGroup, string> = {
  state: "State universities",
  public: "Other state universities",
  inst: "State campuses & institutes",
  pg: "Postgraduate institutes",
  priv: "Private universities & campuses",
  prof: "Professional & vocational",
};

export const SL_INSTITUTIONS: readonly SriLankaInstitution[] = [
  { name: "University of Colombo", shortName: "UOC", group: "state", district: "Colombo" },
  { name: "University of Peradeniya", shortName: "UOP", group: "state", district: "Kandy" },
  { name: "University of Sri Jayewardenepura", shortName: "USJ", group: "state", district: "Colombo" },
  { name: "University of Kelaniya", shortName: "UOK", group: "state", district: "Gampaha" },
  { name: "University of Moratuwa", shortName: "UOM", group: "state", district: "Colombo" },
  { name: "University of Jaffna", shortName: "UOJ", group: "state", district: "Jaffna" },
  { name: "University of Ruhuna", shortName: "UOR", group: "state", district: "Matara" },
  { name: "Open University of Sri Lanka", shortName: "OUSL", group: "state", district: "Colombo" },
  { name: "Eastern University, Sri Lanka", shortName: "EUSL", group: "state", district: "Batticaloa" },
  { name: "South Eastern University of Sri Lanka", shortName: "SEUSL", group: "state", district: "Ampara" },
  { name: "Rajarata University of Sri Lanka", shortName: "RUSL", group: "state", district: "Anuradhapura" },
  { name: "Sabaragamuwa University of Sri Lanka", shortName: "SUSL", group: "state", district: "Ratnapura" },
  { name: "Wayamba University of Sri Lanka", shortName: "WUSL", group: "state", district: "Kurunegala" },
  { name: "Uva Wellassa University", shortName: "UWU", group: "state", district: "Badulla" },
  { name: "University of the Visual and Performing Arts", shortName: "UVPA", group: "state", district: "Colombo" },
  { name: "Gampaha Wickramarachchi University of Indigenous Medicine", shortName: "GWUIM", group: "state", district: "Gampaha" },
  { name: "University of Vavuniya", shortName: "UOV", group: "state", district: "Vavuniya" },
  { name: "General Sir John Kotelawala Defence University", shortName: "KDU", group: "public", district: "Colombo" },
  { name: "Buddhist and Pali University of Sri Lanka", shortName: "BPU", group: "public", district: "Colombo" },
  { name: "Buddhasravaka Bhiksu University", shortName: "BBU", group: "public", district: "Anuradhapura" },
  { name: "Ocean University of Sri Lanka", shortName: "OCU", group: "public", district: "Colombo" },
  { name: "University of Vocational Technology", shortName: "UNIVOTEC", group: "public", district: "Colombo" },
  { name: "University of Colombo School of Computing", shortName: "UCSC", group: "inst", district: "Colombo" },
  { name: "Sri Palee Campus, University of Colombo", shortName: "", group: "inst", district: "Kalutara" },
  { name: "Trincomalee Campus, Eastern University", shortName: "", group: "inst", district: "Trincomalee" },
  { name: "Swami Vipulananda Institute of Aesthetic Studies", shortName: "SVIAS", group: "inst", district: "Batticaloa" },
  { name: "Institute of Indigenous Medicine, University of Colombo", shortName: "IIM", group: "inst", district: "Colombo" },
  { name: "Sri Lanka Institute of Advanced Technological Education (ATI)", shortName: "SLIATE", group: "inst", district: "" },
  { name: "National Institute of Business Management", shortName: "NIBM", group: "inst", district: "Colombo" },
  { name: "National Institute of Education", shortName: "NIE", group: "inst", district: "Colombo" },
  { name: "Sri Lanka Institute of Development Administration", shortName: "SLIDA", group: "inst", district: "Colombo" },
  { name: "National Institute of Social Development", shortName: "NISD", group: "inst", district: "Colombo" },
  { name: "Institute of Surveying and Mapping", shortName: "ISM", group: "inst", district: "Badulla" },
  { name: "Sri Lanka Institute of Nanotechnology", shortName: "SLINTEC", group: "inst", district: "Colombo" },
  { name: "National College of Education", shortName: "NCOE", group: "inst", district: "" },
  { name: "Postgraduate Institute of Medicine", shortName: "PGIM", group: "pg", district: "Colombo" },
  { name: "Postgraduate Institute of Management", shortName: "PIM", group: "pg", district: "Colombo" },
  { name: "Postgraduate Institute of Science", shortName: "PGIS", group: "pg", district: "Kandy" },
  { name: "Postgraduate Institute of Agriculture", shortName: "PGIA", group: "pg", district: "Kandy" },
  { name: "Postgraduate Institute of Archaeology", shortName: "PGIAR", group: "pg", district: "Colombo" },
  { name: "Sri Lanka Institute of Information Technology", shortName: "SLIIT", group: "priv", district: "Colombo" },
  { name: "NSBM Green University", shortName: "NSBM", group: "priv", district: "Colombo" },
  { name: "Informatics Institute of Technology", shortName: "IIT", group: "priv", district: "Colombo" },
  { name: "Asia Pacific Institute of Information Technology", shortName: "APIIT", group: "priv", district: "Colombo" },
  { name: "SLTC Research University", shortName: "SLTC", group: "priv", district: "Colombo" },
  { name: "CINEC Campus", shortName: "CINEC", group: "priv", district: "Colombo" },
  { name: "Horizon Campus", shortName: "", group: "priv", district: "Colombo" },
  { name: "ESOFT Metro Campus", shortName: "ESOFT", group: "priv", district: "Colombo" },
  { name: "International College of Business and Technology", shortName: "ICBT", group: "priv", district: "Colombo" },
  { name: "BCAS Campus", shortName: "BCAS", group: "priv", district: "Colombo" },
  { name: "KAATSU International University", shortName: "KIU", group: "priv", district: "Colombo" },
  { name: "Saegis Campus", shortName: "", group: "priv", district: "Colombo" },
  { name: "Aquinas College of Higher Studies", shortName: "", group: "priv", district: "Colombo" },
  { name: "SANASA Campus", shortName: "", group: "priv", district: "Kegalle" },
  { name: "Business Management School", shortName: "BMS", group: "priv", district: "Colombo" },
  { name: "Royal Institute Colombo", shortName: "", group: "priv", district: "Colombo" },
  { name: "International Institute of Health Sciences", shortName: "IIHS", group: "priv", district: "Gampaha" },
  { name: "Institute of Technological Studies", shortName: "ITS", group: "priv", district: "Colombo" },
  { name: "Sri Lanka International Buddhist Academy", shortName: "SIBA", group: "priv", district: "Kandy" },
  { name: "Australian College of Business and Technology", shortName: "ACBT", group: "priv", district: "Colombo" },
  { name: "ANC Education", shortName: "ANC", group: "priv", district: "Colombo" },
  { name: "Benedict XVI Catholic Institute of Higher Education", shortName: "", group: "priv", district: "" },
  { name: "Institute of Chartered Accountants of Sri Lanka", shortName: "CA Sri Lanka", group: "prof", district: "Colombo" },
  { name: "CIMA Sri Lanka", shortName: "CIMA", group: "prof", district: "Colombo" },
  { name: "Institution of Engineers Sri Lanka", shortName: "IESL", group: "prof", district: "Colombo" },
  { name: "Sri Lanka Law College", shortName: "", group: "prof", district: "Colombo" },
  { name: "Sri Lanka Institute of Marketing", shortName: "SLIM", group: "prof", district: "Colombo" },
  { name: "AAT Sri Lanka", shortName: "AAT", group: "prof", district: "Colombo" },
  { name: "Chartered Institute of Personnel Management", shortName: "CIPM", group: "prof", district: "Colombo" },
  { name: "Institute of Chemistry Ceylon", shortName: "", group: "prof", district: "Colombo" },
  { name: "National Apprentice and Industrial Training Authority", shortName: "NAITA", group: "prof", district: "" },
  { name: "Vocational Training Authority", shortName: "VTA", group: "prof", district: "" },
  { name: "College of Technology (Department of Technical Education and Training)", shortName: "DTET", group: "prof", district: "" },
];

export const SL_DISTRICTS: readonly string[] = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya",
  "Galle", "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar",
  "Vavuniya", "Mullaitivu", "Batticaloa", "Ampara", "Trincomalee",
  "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla",
  "Monaragala", "Ratnapura", "Kegalle",
];
