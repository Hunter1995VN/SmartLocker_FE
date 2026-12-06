import apiClient from './client';
import type { ApiResponse } from './bookingService';

export interface AdminRefundDto {
  paymentId: string;
  bookingId: string;
  bookingCode: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhoneNumber: string;
  stationName: string;
  lockerCode: string;
  originalAmount: number;
  refundAmount: number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
  orderCode: string;
  cancellationReason?: string;
  cancelPolicyRate?: number;
  requestedAt: string;
  processedAt?: string;
  /** AWAITING_INFO | AWAITING_APPROVAL | AWAITING_TRANSFER | TRANSFERRED | REJECTED */
  stage: 'AWAITING_INFO' | 'AWAITING_APPROVAL' | 'AWAITING_TRANSFER' | 'TRANSFERRED' | 'REJECTED';
  bankName?: string;
  bankBin?: string;
  /** Số tài khoản đã che (••••1234). Số đầy đủ lấy qua getTransferInfo (chỉ ADMIN). */
  accountNumberMasked?: string;
  accountHolder?: string;
  transferReference?: string;
  transferredAt?: string;
  adminNote?: string;
}

/** Thông tin đầy đủ để tạo mã VietQR chuyển khoản hoàn tiền (chỉ ADMIN). */
export interface AdminRefundTransferInfoDto {
  paymentId: string;
  bookingCode: string;
  amount: number;
  stage: string;
  bankBin: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferContent: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export const adminRefundService = {
  getRefundRequests: async (status?: string, page: number = 1, pageSize: number = 20) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    params.append('page', page.toString());
    params.append('pageSize', pageSize.toString());

    const response = await apiClient.get<ApiResponse<PagedResult<AdminRefundDto>>>(
      `/api/admin/refunds?${params.toString()}`
    );
    return response.data;
  },

  approveRefund: async (paymentId: string, note?: string) => {
    const response = await apiClient.post<ApiResponse<AdminRefundDto>>(
      `/api/admin/refunds/${paymentId}/approve`,
      { note }
    );
    return response.data;
  },

  requestInfo: async (paymentId: string, note?: string) => {
    const response = await apiClient.post<ApiResponse<AdminRefundDto>>(
      `/api/admin/refunds/${paymentId}/request-info`,
      { note }
    );
    return response.data;
  },

  getTransferInfo: async (paymentId: string) => {
    const response = await apiClient.get<ApiResponse<AdminRefundTransferInfoDto>>(
      `/api/admin/refunds/${paymentId}/transfer-info`
    );
    return response.data;
  },

  confirmTransfer: async (paymentId: string, transferReference: string, note?: string) => {
    const response = await apiClient.post<ApiResponse<AdminRefundDto>>(
      `/api/admin/refunds/${paymentId}/confirm-transfer`,
      { transferReference, note }
    );
    return response.data;
  },

  rejectRefund: async (paymentId: string, note?: string) => {
    const response = await apiClient.post<ApiResponse<AdminRefundDto>>(
      `/api/admin/refunds/${paymentId}/reject`,
      { note }
    );
    return response.data;
  },
};

export default adminRefundService;

