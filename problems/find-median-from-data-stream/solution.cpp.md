## Approach

Maintain two heaps: a max-heap for the lower half and a min-heap for the upper half. Balance them so the max-heap has at most one more element. The median is either the max-heap top (odd count) or the average of both tops (even count).

## Complexity Analysis

- **Time Complexity:** O(log n) per addNum, O(1) per findMedian.
- **Space Complexity:** O(n) for the two heaps.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <queue>
using namespace std;

class MedianFinder {
    priority_queue<int> lo;                             // max-heap: lower half
    priority_queue<int, vector<int>, greater<int>> hi;  // min-heap: upper half
public:
    MedianFinder() {}

    void addNum(int num) {
        lo.push(num);
        hi.push(lo.top()); lo.pop();
        if (hi.size() > lo.size()) {
            lo.push(hi.top()); hi.pop();
        }
    }

    double findMedian() {
        if (lo.size() > hi.size()) return lo.top();
        return (lo.top() + hi.top()) / 2.0;
    }
};
```

## Important Edge Cases

- Single element added → median is that element.
- Two elements → average of both.
- Large stream with duplicates → heaps handle duplicates naturally.
