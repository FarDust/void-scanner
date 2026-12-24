// filepath: /home/atelo/projects/void_scanner/__tests__/api/anomalies.test.ts
import { createMocks } from 'node-mocks-http';
import handler from '@/pages/api/anomalies'; 

describe('/api/anomalies API Route', () => {
  it('should return 405 for non-GET requests', async () => {
    const { req, res } = createMocks({
      method: 'POST',
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(405);
    expect(res._getJSONData()).toEqual({ error: 'Method not allowed' });
  });

  it('should return 500 if the backend API fails', async () => {
    const { req, res } = createMocks({
      method: 'GET',
      query: {
        page: '1',
        page_size: '12'
      }
    });

    // Mock fetch to simulate a backend failure
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: false,
        statusText: 'Internal Server Error',
      })
    ) as jest.Mock;

    await handler(req, res);

    expect(res._getStatusCode()).toBe(500);
    expect(res._getJSONData()).toEqual({ error: 'Failed to fetch anomalies' });
  });

  it('should return 200 and data if the backend API succeeds', async () => {
    const { req, res } = createMocks({
      method: 'GET',
      query: {
        page: '1',
        page_size: '12',
        is_anomaly: 'true'
      }
    });

    const mockData = {
      results: [
        {
          id: 'anomaly-123',
          file_path: '/path/to/image.png',
          is_anomaly: true,
          anomaly_score: 0.92
        }
      ],
      total_count: 1,
      page: 1,
      total_pages: 1
    };

    // Mock fetch to simulate a successful backend response
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockData),
      })
    ) as jest.Mock;

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(res._getJSONData()).toEqual(mockData);
    
    // Verify the URL, including the default sort order the route adds
    const expectedUrl = `${process.env.API_URL}/images/search?page=1&page_size=12&sort_by=processed_at&sort_order=desc&is_anomaly=true`;
    expect(global.fetch).toHaveBeenCalledWith(
      expectedUrl,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'Content-Type': 'application/json'
        })
      })
    );
  });

  it('should forward the sort order and filters from the request', async () => {
    const query = {
      page: '2',
      page_size: '5',
      sort_by: 'anomaly_score',
      sort_order: 'asc',
      is_anomaly: 'false',
      min_score: '1.5',
      is_classified: 'true'
    };
    const { req, res } = createMocks({ method: 'GET', query });

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: [] }),
    });
    global.fetch = fetchMock;

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    const [url] = fetchMock.mock.calls[0];
    expect(Object.fromEntries(new URLSearchParams(url.split('?')[1]))).toEqual(query);
  });
});
