import axios from "../../utils/axios";
import { MediaService, type SignedUpload } from "../MediaService";

jest.mock("../../utils/axios", () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

// The factory cannot close over outer variables, so the spy is created inside
// and handed back on the mocked module.
jest.mock("axios", () => {
    const put = jest.fn();
    return {
        __esModule: true,
        create: jest.fn(() => ({ put })),
        default: { __put: put },
    };
});

const mockedAxios = axios as jest.Mocked<typeof axios>;
const barePut = (jest.requireMock("axios") as { default: { __put: jest.Mock } }).default.__put;

const signed: SignedUpload = {
    key: "communities/7/avatar/abc.jpg",
    upload_url: "https://bucket.example.test/communities/7/avatar/abc.jpg",
    headers: { "Content-Type": "image/jpeg", "Content-Length": "1234", "X-Empty": null },
    expires_at: "2026-11-01T00:00:00+00:00",
};

beforeEach(() => {
    jest.clearAllMocks();
    (global as any).fetch = jest.fn(async () => ({ blob: async () => ({ size: 1234 }) }));
});

describe("MediaService.sign", () => {
    it("asks the API for a signature and unwraps the envelope", async () => {
        mockedAxios.post.mockResolvedValue({ data: { data: signed } } as any);

        const result = await MediaService.sign({
            purpose: "community_avatar",
            community: "andes",
            content_type: "image/jpeg",
            byte_size: 1234,
        });

        const [url, body] = mockedAxios.post.mock.calls[0];
        expect(url).toBe("/uploads/sign");
        expect(body).toEqual({
            purpose: "community_avatar",
            community: "andes",
            content_type: "image/jpeg",
            byte_size: 1234,
        });
        expect(result.key).toBe(signed.key);
    });
});

describe("MediaService.upload", () => {
    /**
     * The whole point of this test. The shared instance attaches the Sanctum
     * token to every request, so uploading through it would hand our session
     * token to a third party and break the signature besides.
     */
    it("never uploads through the authenticated client", async () => {
        await MediaService.upload(signed, "file:///tmp/pic.jpg", "image/jpeg");

        expect(mockedAxios.put).not.toHaveBeenCalled();
        expect(mockedAxios.post).not.toHaveBeenCalled();
        expect(barePut).toHaveBeenCalledTimes(1);
    });

    it("replays the signed headers and drops the empty ones", async () => {
        await MediaService.upload(signed, "file:///tmp/pic.jpg", "image/jpeg");

        const [url, , config] = barePut.mock.calls[0];
        expect(url).toBe(signed.upload_url);
        expect(config.headers).toEqual({
            "Content-Type": "image/jpeg",
            "Content-Length": "1234",
        });
        expect(config.headers).not.toHaveProperty("Authorization");
        expect(config.headers).not.toHaveProperty("X-Empty");
    });

    it("returns the key the server chose, not one of its own", async () => {
        await expect(
            MediaService.upload(signed, "file:///tmp/pic.jpg", "image/jpeg"),
        ).resolves.toBe(signed.key);
    });
});

it('passes a React Native Blob through Axios without JSON serialization', async () => {
    // The native Blob exposes _data; Axios treats it as an object by default.
    class NativeBlob {
        _data = { blobId: 'native-blob', size: 1234, type: 'image/jpeg' };
    }
    const nativeBlob = new NativeBlob();
    (global as any).fetch = jest.fn(async () => ({ blob: async () => nativeBlob }));
    await MediaService.upload(signed, 'file:///tmp/native.jpg', 'image/jpeg');
    const [url, body, config] = barePut.mock.calls[0];
    const actualAxios = jest.requireActual('axios').default;
    let sentBody: unknown;
    await actualAxios.put(url, body, {
        ...config,
        adapter: async (request: any) => {
            sentBody = request.data;
            return { status: 200, statusText: 'OK', data: '', headers: {}, config: request };
        },
    });
    expect(sentBody).toBe(nativeBlob);
    expect(typeof sentBody).not.toBe('string');
});
