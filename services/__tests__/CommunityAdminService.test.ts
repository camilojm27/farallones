import axios from '../../utils/axios';
import { CommunityAdminService } from '../CommunityAdminService';

jest.mock('../../utils/axios', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('CommunityAdminService verification + member management', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedAxios.get.mockResolvedValue({ data: { data: [] } } as any);
        mockedAxios.post.mockResolvedValue({ data: { data: {} } } as any);
        mockedAxios.patch.mockResolvedValue({ data: { data: {} } } as any);
        mockedAxios.delete.mockResolvedValue({ data: { data: {} } } as any);
    });

    // FARA-P0.3: member verification queue.
    it('lists pending verifications', async () => {
        await CommunityAdminService.listPendingVerifications('andes');
        expect(mockedAxios.get).toHaveBeenCalledWith('/communities/andes/pending-verifications');
    });

    it('approves a verification with verified document ids', async () => {
        await CommunityAdminService.approveVerification('andes', 9, {
            verified_document_ids: [1, 2],
        });
        expect(mockedAxios.post).toHaveBeenCalledWith(
            '/communities/andes/members/9/verify-approve',
            { verified_document_ids: [1, 2] },
        );
    });

    it('rejects a verification with a review note', async () => {
        await CommunityAdminService.rejectVerification('andes', 9, 'documento ilegible');
        expect(mockedAxios.post).toHaveBeenCalledWith(
            '/communities/andes/members/9/verify-reject',
            { review_note: 'documento ilegible' },
        );
    });

    // FARA-P1.5: member management.
    it('updates a member role via PATCH', async () => {
        await CommunityAdminService.updateMemberRole('andes', 9, 'moderator');
        expect(mockedAxios.patch).toHaveBeenCalledWith('/communities/andes/members/9', {
            role_key: 'moderator',
        });
    });

    it('bans a member', async () => {
        await CommunityAdminService.banMember('andes', 9, 'spam');
        expect(mockedAxios.post).toHaveBeenCalledWith('/communities/andes/members/9/ban', {
            review_note: 'spam',
        });
    });

    it('transfers ownership with the target user id', async () => {
        await CommunityAdminService.transferOwnership('andes', 12);
        expect(mockedAxios.post).toHaveBeenCalledWith('/communities/andes/transfer-ownership', {
            target_user_id: 12,
        });
    });
});
