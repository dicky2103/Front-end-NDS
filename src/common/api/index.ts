import { paths } from '@/paths'
import { authClient } from '@/lib/auth/client';
import { ApiResponse, ErrorResponse } from './type'

const API_URL: string = process.env.NEXT_PUBLIC_API_URL ?? 'https://ops-vision.bri.co.id/api/'

type RequestOption = {
  queries?: Record<string, any>
  withAuth?: boolean
  signal?: AbortSignal
  isLocal?: boolean
  version?: string
}

const get = async <T>(endpoint: string, option?: RequestOption): Promise<ApiResponse<T>> => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (option?.queries !== undefined) {
    endpoint += buildQueryParam(option?.queries as Record<string, any>)
  }


  if (option?.withAuth) {
    const token = localStorage.getItem('token')

    // handle by creating intercept
    if (!token) {
      return {
        status: 401,
        message: 'unauthorized',
        valid: false,
        data: null,
      }
    }

    headers.Authorization = `Bearer ${token}`
  }
  //  const endPoint = option?.version ? `${option?.version}/${endpoint}` : `v1/${endpoint}`
  // const endPoint = option?.version
  //   ? `${option?.version}/${endpoint}`
  //   : endpoint.startsWith('v1/') || endpoint.startsWith('/api/v1/')
  //   ? endpoint
  //   : `v1/${endpoint}`;
  let endPoint: string;
  if (option?.version) {
    endPoint = `${option?.version}/${endpoint}`;
  } else if (endpoint.startsWith('v1/') || endpoint.startsWith('/api/v1/')) {
    // If endpoint already has v1/, use it as-is but ensure no double slashes
    endPoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  } else {
    endPoint = `v1/${endpoint}`;
  }

  console.log("API_URL:", API_URL);
  console.log("endPoint:", endPoint);
  
  // Construct the full URL properly
  const baseUrl = !option?.isLocal ? API_URL : '';
  const fullUrl = endPoint.startsWith('/') 
    ? `${baseUrl}${endPoint}` 
    : `${baseUrl}/${endPoint}`;
  
  console.log("Full URL being fetched:", fullUrl);

  const response: Response = await fetch(fullUrl, {
    signal: option?.signal,
    method: 'GET',
    headers: headers,
  })

  // Read response as text first to handle multiple JSON objects
  const responseText = await response.text()
  
  let resJson: ApiResponse<T>
  try {
    // Try to parse as single JSON object
    resJson = JSON.parse(responseText) as ApiResponse<T>
  } catch (error) {
    // If parsing fails, try to handle multiple JSON objects concatenated together
    // Find all JSON objects by matching balanced braces
    const jsonObjects: string[] = []
    let braceCount = 0
    let startIndex = -1
    
    for (let i = 0; i < responseText.length; i++) {
      if (responseText[i] === '{') {
        if (braceCount === 0) {
          startIndex = i
        }
        braceCount++
      } else if (responseText[i] === '}') {
        braceCount--
        if (braceCount === 0 && startIndex !== -1) {
          // Found a complete JSON object
          const jsonStr = responseText.substring(startIndex, i + 1)
          jsonObjects.push(jsonStr)
          startIndex = -1
        }
      }
    }
    
    if (jsonObjects.length > 0) {
      // Use the last JSON object (usually the table data)
      try {
        resJson = JSON.parse(jsonObjects[jsonObjects.length - 1]) as ApiResponse<T>
      } catch (parseError) {
        // If still fails, throw original error
        throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : String(error)}`)
      }
    } else {
      // If no valid JSON objects found, throw original error
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  interceptor(resJson.status)

  if (!resJson.valid) {
    throw {
      status: resJson.status,
      message: resJson.message,
    } as ErrorResponse
  }

  return {
    status: resJson.status,
    message: resJson.message,
    data: resJson.data,
    valid: resJson.valid,
  }
}

const post = async <T extends object, K>(
  endpoint: string,
  option?: RequestOption & { data?: T }
): Promise<ApiResponse<K>> => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    // 'Content-Type': 'application/json', // Ensure JSON Content-Type
  };

  if (option?.withAuth) {
    const token = localStorage.getItem('token');
    if (!token) {
      console.warn('No token found for authenticated request');
      return {
        status: 401,
        message: 'unauthorized',
        valid: false,
        data: null,
      };
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let endPoint: string;
  if (option?.version) {
    endPoint = `${option?.version}/${endpoint}`;
  } else if (endpoint.startsWith('v1/') || endpoint.startsWith('/api/v1/')) {
    endPoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  } else {
    endPoint = `v1/${endpoint}`;
  }

  const baseUrl = API_URL;
  const fullUrl = endPoint.startsWith('/') 
    ? `${baseUrl}${endPoint}` 
    : `${baseUrl}/${endPoint}`;

  const response: Response = await fetch(fullUrl, {
    method: 'POST',
    headers,
    signal: option?.signal,
    body: JSON.stringify(option?.data || {}),
  });

  const resJson: ApiResponse<K> = (await response.json()) as ApiResponse<K>;

  interceptor(resJson.status);

  if (!resJson.valid) {
    console.error('Invalid response received:', resJson);
    throw {
      status: resJson.status,
      message: resJson.message,
    } as ErrorResponse;
  }

  return {
    status: resJson.status,
    message: resJson.message,
    data: resJson.data,
    valid: resJson.valid,
  };
};

const put = async <T>(
  endpoint: string,
  option?: RequestOption & { data?: T }
): Promise<ApiResponse<T>> => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    // 'Content-Type': 'application/json', // Ensure Content-Type is properly set
  };

  // Add Authorization header if `withAuth` is true
  if (option?.withAuth) {
    const token = localStorage.getItem('token');
    if (!token) {
      return {
        status: 401,
        message: 'unauthorized',
        valid: false,
        data: null,
      };
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let endPoint: string;
  if (option?.version) {
    endPoint = `${option?.version}/${endpoint}`;
  } else if (endpoint.startsWith('v1/') || endpoint.startsWith('/api/v1/')) {
    endPoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  } else {
    endPoint = `v1/${endpoint}`;
  }

  const baseUrl = API_URL;
  const fullUrl = endPoint.startsWith('/') 
    ? `${baseUrl}${endPoint}` 
    : `${baseUrl}/${endPoint}`;

  const response: Response = await fetch(fullUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify(option?.data || {}), // Ensure the body is properly set
  });

  if (!response.ok) {
    throw new Error(`Failed to update resource: ${response.statusText}`);
  }

  const resJson: ApiResponse<T> = (await response.json()) as ApiResponse<T>;

  interceptor(resJson.status);

  if (!resJson.valid) {
    throw {
      status: resJson.status,
      message: resJson.message,
    } as ErrorResponse;
  }

  return {
    status: resJson.status,
    message: resJson.message,
    data: resJson.data,
    valid: resJson.valid,
  };
};

const del = async <K>(endpoint: string, option?: RequestOption & { data?: K }): Promise<ApiResponse<K>> => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  // Add Authorization header if `withAuth` is true
  if (option?.withAuth) {
    const token = localStorage.getItem('token');
    if (!token) {
      return {
        status: 401,
        message: 'unauthorized',
        valid: false,
        data: null,
      };
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let endPoint: string;
  if (option?.version) {
    endPoint = `${option?.version}/${endpoint}`;
  } else if (endpoint.startsWith('v1/') || endpoint.startsWith('/api/v1/')) {
    endPoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  } else {
    endPoint = `v1/${endpoint}`;
  }

  const baseUrl = API_URL;
  const fullUrl = endPoint.startsWith('/') 
    ? `${baseUrl}${endPoint}` 
    : `${baseUrl}/${endPoint}`;

  const response: Response = await fetch(fullUrl, {
    method: 'DELETE',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to delete resource: ${response.statusText}`);
  }

  const resJson: ApiResponse<K> = (await response.json()) as ApiResponse<K>;

  interceptor(resJson.status);

  if (!resJson.valid) {
    throw {
      status: resJson.status,
      message: resJson.message,
    } as ErrorResponse;
  }

  return {
    status: resJson.status,
    message: resJson.message,
    data: resJson.data,
    valid: resJson.valid,
  };
};

function getFilenameFromContentDisposition(contentDisposition?: string | null) {
  if (!contentDisposition) return null
  const match = contentDisposition.match(/filename="(.+?)"/);
  return match ? match[1] : null;
}

const downloadFile = async (endpoint: string, mimeType: string, defaultFilename: string, option?: RequestOption): Promise<void> => {
  const headers: Record<string, string> = {
    Accept: mimeType,
  };

  if (option?.queries !== undefined) {
    endpoint += buildQueryParam(option?.queries as Record<string, any>);
  }

  if (option?.withAuth) {
    const token = localStorage.getItem('token');

    if (!token) {
      throw new Error('Unauthorized: No token found');
    }

    headers.Authorization = `Bearer ${token}`;
  }

  let endPoint: string;
  if (option?.version) {
    endPoint = `${option?.version}/${endpoint}`;
  } else if (endpoint.startsWith('v1/') || endpoint.startsWith('/api/v1/')) {
    endPoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  } else {
    endPoint = `v1/${endpoint}`;
  }

  const baseUrl = !option?.isLocal ? API_URL : '';
  const fullUrl = endPoint.startsWith('/') 
    ? `${baseUrl}${endPoint}` 
    : `${baseUrl}/${endPoint}`;

  const response: Response = await fetch(fullUrl, {
    method: 'GET',
    headers: headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to download CSV: ${response.statusText}`);
  }

  // Create a blob from the response data
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = getFilenameFromContentDisposition(response.headers.get('Content-Disposition')) ?? defaultFilename; // You can set the filename here
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
};

const buildQueryParam = (queries: Record<string, any>): string => {
  let param = ''
  const keys = Object.keys(queries)

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    const value = queries[key]

    if (value == null) continue
    if (value instanceof Array) {
      value.forEach((m, j) => {
        i === 0 && j === 0 ? (param += `?${key}=${m}`) : (param += `&${key}=${m}`)
      })
    } else {
      i === 0 ? (param += `?${key}=${value}`) : (param += `&${key}=${value}`)
    }
  }

  return param
}

const interceptor = (status: number) => {
  if (status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('filter')
    window.location.replace(paths.auth.signIn)
  } else {
    let timeoutId = localStorage.getItem('localStorageId')
    if (timeoutId) {
      const timeoutIdNumber = parseInt(timeoutId, 10)
      clearTimeout(timeoutIdNumber)
    }
    timeoutId = `${setTimeout(() => {
      authClient.signOut()
      window.location.replace(paths.auth.signIn)
    }, 3 * 60 * 60 * 1000)}`
    localStorage.setItem('localStorageId', timeoutId)
  }
}

export { get, post, put, del, downloadFile }
