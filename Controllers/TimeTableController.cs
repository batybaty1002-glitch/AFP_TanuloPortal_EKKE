using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TanuloPortal.Data;
using TanuloPortal.Extensions;
using TanuloPortal.Models;

namespace TanuloPortal.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class TimeTableController : ControllerBase
    {
        private const string DayRangeMessage = "A nap értéke 1 (Hétfő) és 7 (Vasárnap) között lehet.";
        private readonly AppDbContext _context;

        public TimeTableController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<TimeTableItem>>> GetTimeTable()
        {
            var userId = User.GetUserId();

            return await _context.TimeTableItems
                .AsNoTracking()
                .Where(t => t.UserId == userId)
                .OrderBy(t => t.DayOfWeek)
                .ThenBy(t => t.StartTime)
                .ToListAsync();
        }

        [HttpGet("day/{dayOfWeek:int}")]
        public async Task<ActionResult<IEnumerable<TimeTableItem>>> GetTimeTableByDay(int dayOfWeek)
        {
            if (dayOfWeek < 1 || dayOfWeek > 7)
            {
                return BadRequest(new { message = DayRangeMessage });
            }

            var userId = User.GetUserId();

            return await _context.TimeTableItems
                .AsNoTracking()
                .Where(t => t.UserId == userId && t.DayOfWeek == dayOfWeek)
                .OrderBy(t => t.StartTime)
                .ToListAsync();
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<TimeTableItem>> GetTimeTableItem(int id)
        {
            var userId = User.GetUserId();
            var item = await _context.TimeTableItems.AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);

            if (item == null)
            {
                return NotFound(new { message = "Az órarendi elem nem található." });
            }

            return item;
        }

        [HttpPost]
        public async Task<ActionResult<TimeTableItem>> PostTimeTableItem([FromBody] TimeTableInput input)
        {
            var userId = User.GetUserId();

            var error = await ValidateAsync(input, userId, currentId: null);
            if (error != null)
            {
                return error;
            }

            var item = new TimeTableItem { UserId = userId };
            Apply(item, input);

            _context.TimeTableItems.Add(item);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetTimeTableItem), new { id = item.Id }, item);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> PutTimeTableItem(int id, [FromBody] TimeTableInput input)
        {
            var userId = User.GetUserId();
            var item = await _context.TimeTableItems.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
            if (item == null)
            {
                return NotFound(new { message = "Az órarendi elem nem található." });
            }

            var error = await ValidateAsync(input, userId, currentId: id);
            if (error != null)
            {
                return error;
            }

            Apply(item, input);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteTimeTableItem(int id)
        {
            var userId = User.GetUserId();
            var item = await _context.TimeTableItems.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);
            if (item == null)
            {
                return NotFound(new { message = "Az órarendi elem nem található." });
            }

            _context.TimeTableItems.Remove(item);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        /// <summary>Időrendi ellenőrzés és ütközésvizsgálat az adott napon.</summary>
        private async Task<ActionResult?> ValidateAsync(TimeTableInput input, int userId, int? currentId)
        {
            // Az ÓÓ:PP formátum miatt a szöveges összehasonlítás időrendi sorrendet ad.
            if (string.CompareOrdinal(input.StartTime, input.EndTime) >= 0)
            {
                return BadRequest(new { message = "A befejezési időpontnak a kezdés után kell lennie." });
            }

            var conflict = await _context.TimeTableItems.AsNoTracking()
                .Where(t => t.UserId == userId
                            && t.DayOfWeek == input.DayOfWeek
                            && (currentId == null || t.Id != currentId)
                            && string.Compare(t.StartTime, input.EndTime) < 0
                            && string.Compare(input.StartTime, t.EndTime) < 0)
                .FirstOrDefaultAsync();

            if (conflict != null)
            {
                return Conflict(new
                {
                    message = $"Ütközés: ebben az idősávban már van órád ({conflict.SubjectName}, {conflict.StartTime}–{conflict.EndTime})."
                });
            }

            return null;
        }

        private static void Apply(TimeTableItem item, TimeTableInput input)
        {
            item.SubjectName = input.SubjectName.Trim();
            item.DayOfWeek = input.DayOfWeek;
            item.StartTime = input.StartTime;
            item.EndTime = input.EndTime;
            item.Room = string.IsNullOrWhiteSpace(input.Room) ? null : input.Room.Trim();
            item.Teacher = string.IsNullOrWhiteSpace(input.Teacher) ? null : input.Teacher.Trim();
            item.Color = string.IsNullOrWhiteSpace(input.Color) ? "#6366F1" : input.Color;
        }
    }
}
