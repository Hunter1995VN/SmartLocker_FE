import apiClient from './client';

export interface LostItemCase {
  reportId: string;
  bookingId: string;
  status: string;
  stage: string;
  assignedStaffName?: string | null;
  assignedAt?: string | null;
  foundPhoto?: string | null;
  storageLocation?: string | null;
  foundNote?: string | null;
  foundAt?: string | null;
  customerDecision?: string | null;
  customerNote?: string | null;
  decidedAt?: string | null;
  rejectCount: number;
  returnMethod?: string | null;
  returnBookingId?: string | null;
  returnBookingCode?: string | null;
  returnLockerCode?: string | null;
  stationName?: string | null;
  stationAddress?: string | null;
  pickupDeadline?: string | null;
  returnedAt?: string | null;
  abandonedRecordCode?: string | null;
  pickupPin?: string | null;
  handoverCode?: string | null;
  handoverCodeIssued: boolean;
}

export interface ReturnLocker {
  id: string;
  lockerCode: string;
  size: string;
  isInspectionLocker: boolean;
}

interface OpResponse {
  message: string;
  case?: LostItemCase | null;
}

const adminBase = '/api/admin/traveler-support/lost-cases';

const lostItemWorkflowService = {
  // Khách hàng
  getCustomerCases: async (bookingId: string) =>
    (await apiClient.get<LostItemCase[]>(`/api/bookings/${bookingId}/support/lost-cases`)).data,
  decide: async (bookingId: string, reportId: string, body: { accept: boolean; method?: 'LOCKER' | 'COUNTER'; note?: string }) =>
    (await apiClient.post<OpResponse>(`/api/bookings/${bookingId}/support/lost-cases/${reportId}/decision`, body)).data,

  // Nhân viên
  getStaffCases: async () => (await apiClient.get<LostItemCase[]>(adminBase)).data,
  getReturnLockers: async (reportId: string) =>
    (await apiClient.get<ReturnLocker[]>(`${adminBase}/${reportId}/return-lockers`)).data,
  claim: async (reportId: string) => (await apiClient.post<OpResponse>(`${adminBase}/${reportId}/claim`)).data,
  recordFound: async (reportId: string, body: { photo: string; storageLocation: string; note?: string }) =>
    (await apiClient.post<OpResponse>(`${adminBase}/${reportId}/found`, body)).data,
  stow: async (reportId: string, lockerId: string) =>
    (await apiClient.post<OpResponse>(`${adminBase}/${reportId}/stow`, { lockerId })).data,
  handover: async (reportId: string, code: string) =>
    (await apiClient.post<OpResponse>(`${adminBase}/${reportId}/handover`, { code })).data,
};

export function apiErrorMessage(error: unknown): string | undefined {
  return (error as { response?: { data?: { message?: string } } }).response?.data?.message;
}

export default lostItemWorkflowService;
