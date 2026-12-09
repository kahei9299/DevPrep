## Approach

Use a min-heap of size k. Iterate through the array, maintaining only the k largest elements. The heap's top is the k-th largest. Alternatively, `nth_element` gives O(n) average but O(n²) worst case; the heap approach is safer for interviews.

## Complexity Analysis

- **Time Complexity:** O(n log k).
- **Space Complexity:** O(k) for the heap.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        priority_queue<int, vector<int>, greater<int>> minH;
        for (int x : nums) {
            minH.push(x);
            if ((int)minH.size() > k) minH.pop();
        }
        return minH.top();
    }
};
```

## Important Edge Cases

- k = 1 → maximum element.
- k = n → minimum element.
- Array with duplicates → duplicates count as separate elements.
