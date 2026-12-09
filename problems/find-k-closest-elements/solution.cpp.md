## Approach

Binary search for the left boundary of the k-length window. Compare `x - arr[mid]` with `arr[mid + k] - x` to decide which direction to shift the window.

## Complexity Analysis

- **Time Complexity:** O(log(n - k) + k)
- **Space Complexity:** O(1) beyond the output

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findClosestElements(vector<int>& arr, int k, int x) {
        int lo = 0, hi = (int)arr.size() - k;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (x - arr[mid] > arr[mid + k] - x) lo = mid + 1;
            else hi = mid;
        }
        return vector<int>(arr.begin() + lo, arr.begin() + lo + k);
    }
};
```

## Important Edge Cases

- x smaller than all elements: first k elements
- x larger than all elements: last k elements
- x equals an element: that element and its nearest neighbors
