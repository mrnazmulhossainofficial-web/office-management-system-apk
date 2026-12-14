export type Role = 'admin' | 'operator' | 'viewer';
export type UiLang = 'en' | 'bn';
export type PrintMode = 'en' | 'bn' | 'bilingual';
export type ProfileStatus = 'active' | 'draft' | 'pending_review';

export interface EducationItem {
  id: string;
  examEn: string;
  examBn: string;
  groupEn: string;
  groupBn: string;
  resultEn: string;
  resultBn: string;
  passingYear: string;
}

export interface ProfessionalCourseItem {
  id: string;
  courseNameEn: string;
  courseNameBn: string;
  instituteEn: string;
  instituteBn: string;
  resultEn: string;
  resultBn: string;
  year: string;
}

export interface ServicePostingItem {
  id: string;
  unitNameEn: string;
  unitNameBn: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD or '' when current
  isCurrent: boolean;
  isAttachment: boolean;
  remarksEn: string;
  remarksBn: string;
}

export interface AprRecordItem {
  year: string;
  ratingEn: string;
  ratingBn: string;
  remarksEn: string;
  remarksBn: string;
}

export interface ChildItem {
  id: string;
  nameEn: string;
  nameBn: string;
  dob: string; // YYYY-MM-DD
  gender: 'son' | 'daughter';
}

export interface PersonnelRecord {
  id: string;
  status: ProfileStatus;
  createdAt: string;
  updatedAt: string;

  // Module 1: Basic & Official Info (Points 1-10)
  regNo: string;
  rankEn: string;
  rankBn: string;
  fullNameEn: string;
  fullNameBn: string;
  photoUrl: string;
  currentUnitEn: string;
  currentUnitBn: string;
  dob: string;
  enrollmentDate: string;
  currentRankDate: string;
  bloodGroup: string;
  nidNo: string; // Encrypted at rest on server
  passportNo: string;
  passportIssueDate: string;
  passportExpiryDate: string;

  // Module 2: Contact & Social (Points 11-13, 24-25)
  cellPhone: string; // Encrypted at rest on server
  whatsappNo: string; // Encrypted at rest on server
  facebookId: string;
  email: string;
  presentAddressEn: string;
  presentAddressBn: string;
  permVillageEn: string;
  permVillageBn: string;
  permPostOfficeEn: string;
  permPostOfficeBn: string;
  permThanaEn: string;
  permThanaBn: string;
  permDistrictEn: string;
  permDistrictBn: string;

  // Module 3: Education, Courses & Skills (Points 14-17, 22)
  civilEducation: EducationItem[];
  otherQualEn: string;
  otherQualBn: string;
  skillsEn: string;
  skillsBn: string;
  professionalCourses: ProfessionalCourseItem[];
  hobbyEn: string;
  hobbyBn: string;

  // Module 4: Service History & Performance (Points 18-21)
  servicePostings: ServicePostingItem[];
  medalsEn: string;
  medalsBn: string;
  aprHistory: AprRecordItem[];
  punishmentsEn: string;
  punishmentsBn: string;

  // Module 5: Family & Emergency Contacts (Points 23, 26-30)
  nearestRelNameEn: string;
  nearestRelNameBn: string;
  nearestRelUnitEn: string;
  nearestRelUnitBn: string;
  nearestRelMobile: string; // Encrypted at rest on server

  fatherNameEn: string;
  fatherNameBn: string;
  fatherDeceased: boolean;
  fatherCell: string; // Encrypted at rest on server

  motherNameEn: string;
  motherNameBn: string;
  motherDeceased: boolean;
  motherCell: string; // Encrypted at rest on server

  spouseNameEn: string;
  spouseNameBn: string;
  spouseCell: string; // Encrypted at rest on server

  children: ChildItem[];

  emergencyNameEn: string;
  emergencyNameBn: string;
  emergencyRelationEn: string;
  emergencyRelationBn: string;
  emergencyMobile: string; // Encrypted at rest on server
}

export interface OperatorProfile {
  id: string;
  username: string;
  displayNameEn: string;
  displayNameBn: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: Role;
  action:
    | 'SETUP_ADMIN'
    | 'LOGIN'
    | 'CREATE_RECORD'
    | 'UPDATE_RECORD'
    | 'DELETE_RECORD'
    | 'RECORD_POSTING'
    | 'EXPORT_BACKUP'
    | 'IMPORT_BACKUP'
    | 'USER_MANAGE';
  targetRegNo?: string;
  summary: string;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  envPinConfigured: boolean;
  encryptionMode: 'env_key' | 'pin_wrapped';
  operators: OperatorProfile[];
}

export interface SessionInfo {
  token: string;
  operator: OperatorProfile;
}
