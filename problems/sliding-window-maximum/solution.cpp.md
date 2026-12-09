## Approach

Use a monotonic deque storing indices. The front of the deque is always the index of the maximum in the current window. Remove from the back any elements smaller than the new element (they can never be the maximum). Remove from the front when it falls outside the window.

## Complexity Analysis

- **Time Complexity:** O(n) — each element is added and removed at most once
- **Space Complexity:** O(k)

## C++20 Implementation

```cpp
#include <vector>
#include <deque>
using namespace std;

class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        deque<int> dq;
        vector<int> result;
        for (int i = 0; i < (int)nums.size(); i++) {
            while (!dq.empty() && dq.front() <= i - k) dq.pop_front();
            while (!dq.empty() && nums[dq.back()] <= nums[i]) dq.pop_back();
            dq.push_back(i);
            if (i >= k - 1) result.push_back(nums[dq.front()]);
        }
        return result;
    }
};
```

## Important Edge Cases

- k = 1: output equals input
- k = n: single maximum
- Monotonically decreasing: front never changes after initial fill
